package com.brain.blog.service;

import com.alibaba.fastjson.JSON;
import com.alibaba.fastjson.JSONArray;
import com.alibaba.fastjson.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.HttpURLConnection;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 公有领域电子书搜索服务（Open Library + Internet Archive）。
 *
 * 只提供公版/开放访问资源。受版权保护、仅可借阅的书目会返回
 * borrowable 状态并链接到官方借阅页，不提供直链下载。
 */
@Service
public class OpenBookService {

    private static final String SEARCH_URL = "https://openlibrary.org/search.json";
    private static final String SEARCH_FIELDS = "key,title,author_name,first_publish_year,cover_i,ia,ebook_access,has_fulltext";
    private static final int HTTP_TIMEOUT = 12000;

    private final String userAgent;

    public OpenBookService(@Value("${openbook.user-agent:brain-site/1.0 (public domain book search)}") String userAgent) {
        this.userAgent = userAgent;
    }

    /**
     * 搜索全网开放电子书资源。
     *
     * @param keyword 书名 / 作者 / ISBN
     * @param page    从 1 开始
     * @param limit   每页数量（1-50）
     */
    public Map<String, Object> search(String keyword, Integer page, Integer limit) throws IOException {
        String kw = keyword == null ? "" : keyword.trim();
        if (kw.isEmpty()) {
            throw new IllegalArgumentException("请输入搜索关键词");
        }

        int safePage = page == null ? 1 : Math.max(1, page);
        int safeLimit = limit == null ? 20 : Math.min(50, Math.max(1, limit));
        int offset = (safePage - 1) * safeLimit;

        String query = URLEncoder.encode(kw, StandardCharsets.UTF_8.name());
        String fields = URLEncoder.encode(SEARCH_FIELDS, StandardCharsets.UTF_8.name());
        String url = SEARCH_URL
                + "?q=" + query
                + "&fields=" + fields
                + "&limit=" + safeLimit
                + "&offset=" + offset;

        JSONObject response = getJson(url);
        long total = response.getLongValue("numFound");
        JSONArray docs = response.getJSONArray("docs");
        List<Map<String, Object>> books = new ArrayList<>();

        if (docs != null) {
            for (int i = 0; i < docs.size(); i++) {
                JSONObject doc = docs.getJSONObject(i);
                books.add(toBook(doc));
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("total", total);
        result.put("page", safePage);
        result.put("limit", safeLimit);
        result.put("books", books);
        return result;
    }

    /**
     * 获取某本书在 Internet Archive 上可下载的文件列表。
     */
    public Map<String, Object> files(String identifier) throws IOException {
        String id = identifier == null ? "" : identifier.trim();
        if (id.isEmpty() || !id.matches("[A-Za-z0-9_.-]+")) {
            throw new IllegalArgumentException("资源标识不合法");
        }

        JSONObject response = getJson("https://archive.org/metadata/" + id);
        JSONArray files = response.getJSONArray("files");
        List<Map<String, Object>> downloads = new ArrayList<>();

        if (files != null) {
            for (int i = 0; i < files.size(); i++) {
                JSONObject file = files.getJSONObject(i);
                String name = file.getString("name");
                String format = file.getString("format");
                String type = downloadType(name, format);
                if (type == null) {
                    continue;
                }
                Map<String, Object> item = new LinkedHashMap<>();
                item.put("name", name);
                item.put("format", format);
                item.put("type", type);
                item.put("size", file.getLong("size"));
                item.put("url", "https://archive.org/download/" + id + "/" + urlEncodePath(name));
                downloads.add(item);
            }
        }

        if (downloads.isEmpty()) {
            throw new IllegalArgumentException("该资源没有开放下载文件");
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("identifier", id);
        result.put("server", response.getString("server"));
        result.put("dir", response.getString("dir"));
        result.put("downloads", downloads);
        return result;
    }

    private Map<String, Object> toBook(JSONObject doc) {
        String key = doc.getString("key");
        String workId = key == null ? "" : key.replace("/works/", "");
        JSONArray iaArray = doc.getJSONArray("ia");
        String identifier = iaArray == null || iaArray.isEmpty() ? null : iaArray.getString(0);
        String access = doc.getString("ebook_access");
        boolean publicDomain = "public".equals(access);

        Map<String, Object> book = new LinkedHashMap<>();
        book.put("id", workId);
        book.put("title", doc.getString("title"));
        book.put("author", joinAuthors(doc.getJSONArray("author_name")));
        book.put("year", doc.getInteger("first_publish_year"));
        book.put("coverUrl", doc.getInteger("cover_i") == null
                ? null
                : "https://covers.openlibrary.org/b/id/" + doc.getInteger("cover_i") + "-M.jpg");
        book.put("access", access);
        book.put("downloadable", publicDomain && identifier != null);
        book.put("identifier", identifier);
        book.put("detailUrl", "https://openlibrary.org" + (key == null ? "/search" : key));
        return book;
    }

    private String joinAuthors(JSONArray authors) {
        List<String> names = new ArrayList<>();
        if (authors != null) {
            for (int i = 0; i < Math.min(3, authors.size()); i++) {
                names.add(authors.getString(i));
            }
        }
        if (authors != null && authors.size() > 3) {
            names.add("等");
        }
        return String.join("、", names);
    }

    private String downloadType(String name, String format) {
        if (name == null) {
            return null;
        }
        String lower = name.toLowerCase();
        if (lower.endsWith(".pdf")) return "PDF";
        if (lower.endsWith(".epub")) return "EPUB";
        if (lower.endsWith(".txt")) return "TXT";
        if (lower.endsWith(".mobi")) return "MOBI";
        if (lower.endsWith(".djvu")) return "DJVU";
        return null;
    }

    private JSONObject getJson(String url) throws IOException {
        HttpURLConnection connection = null;
        try {
            connection = (HttpURLConnection) URI.create(url).toURL().openConnection();
            connection.setConnectTimeout(HTTP_TIMEOUT);
            connection.setReadTimeout(HTTP_TIMEOUT);
            connection.setRequestProperty("User-Agent", userAgent);
            connection.setRequestProperty("Accept", "application/json");
            connection.setRequestMethod("GET");
            int status = connection.getResponseCode();
            String body = readBody(status >= 400 ? connection.getErrorStream() : connection.getInputStream());
            if (status != 200) {
                throw new IOException("上游服务返回 " + status);
            }
            return JSON.parseObject(body);
        } finally {
            if (connection != null) {
                connection.disconnect();
            }
        }
    }

    private String readBody(java.io.InputStream stream) throws IOException {
        if (stream == null) {
            return "";
        }
        byte[] buffer = new byte[4096];
        int len;
        java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
        while ((len = stream.read(buffer)) != -1) {
            out.write(buffer, 0, len);
        }
        return new String(out.toByteArray(), StandardCharsets.UTF_8);
    }

    /**
     * 仅编码路径段，保留 Internet Archive 文件名中的 “/”。
     */
    private String urlEncodePath(String path) {
        String[] segments = path.split("/");
        StringBuilder encoded = new StringBuilder();
        for (int i = 0; i < segments.length; i++) {
            if (i > 0) encoded.append('/');
            try {
                encoded.append(URLEncoder.encode(segments[i], StandardCharsets.UTF_8.name()));
            } catch (java.io.UnsupportedEncodingException e) {
                throw new IllegalStateException("UTF-8 is unsupported", e);
            }
        }
        return encoded.toString();
    }
}

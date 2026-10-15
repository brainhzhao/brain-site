package com.brain.blog.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.Node;
import org.w3c.dom.NodeList;

import javax.xml.parsers.DocumentBuilder;
import javax.xml.parsers.DocumentBuilderFactory;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 公版电子书搜索服务（Project Gutenberg OPDS）。
 *
 * Project Gutenberg 只收录可自由分发/公版图书，且 OPDS 输出提供稳定的下载链接。
 * 站点仅做索引与下载列表展示，不代理、不存储第三方文件。
 */
@Service
public class OpenBookService {

    private static final String GUTENBERG = "https://www.gutenberg.org";
    private static final String SEARCH_OPDS = GUTENBERG + "/ebooks/search.opds/";
    private static final String BOOK_OPDS = GUTENBERG + "/ebooks/";
    private static final String SEARCH_HTML = GUTENBERG + "/ebooks/search/";
    private static final int HTTP_TIMEOUT = 15000;
    private static final int MAX_LIMIT = 50;
    private static final Pattern BOOK_ID = Pattern.compile("/ebooks/(\\d+)");
    private static final Pattern AUTHOR_LINE = Pattern.compile("^(.+?)(?:\\s+\\d+ downloads)?$");
    private static final Pattern TOTAL_RESULTS = Pattern.compile("<meta\\s+name=\"totalResults\"\\s+content=\"(\\d+)\"");

    private final DocumentBuilderFactory documentBuilderFactory;
    private final String userAgent;
    private String lastQuery;

    public OpenBookService(@Value("${openbook.user-agent:brain-site/1.0 (Project Gutenberg OPDS client)}") String userAgent) {
        this.userAgent = userAgent;
        DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
        try {
            factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
            factory.setFeature("http://xml.org/sax/features/external-general-entities", false);
            factory.setFeature("http://xml.org/sax/features/external-parameter-entities", false);
            factory.setXIncludeAware(false);
            factory.setExpandEntityReferences(false);
        } catch (javax.xml.parsers.ParserConfigurationException e) {
            throw new IllegalStateException("XML parser configuration failed", e);
        }
        this.documentBuilderFactory = factory;
    }

    /**
     * 搜索 Project Gutenberg 的开放电子书。
     */
    public Map<String, Object> search(String keyword, Integer page, Integer limit) throws IOException {
        String kw = keyword == null ? "" : keyword.trim();
        if (kw.isEmpty()) {
            throw new IllegalArgumentException("请输入搜索关键词");
        }

        int safePage = page == null ? 1 : Math.max(1, page);
        int safeLimit = limit == null ? 20 : Math.min(MAX_LIMIT, Math.max(1, limit));
        int offset = (safePage - 1) * safeLimit + 1;
        String query = URLEncoder.encode(kw, StandardCharsets.UTF_8.name());
        String url = SEARCH_OPDS + "?query=" + query + "&start_index=" + offset;
        this.lastQuery = kw;

        Document feed = parseXml(getBody(url, "application/atom+xml"));
        List<Element> entries = childElements(feed.getDocumentElement(), "entry");
        List<Map<String, Object>> books = new ArrayList<>();

        for (Element entry : entries) {
            Map<String, Object> book = toBook(entry);
            if (book != null) {
                books.add(book);
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("total", total(feed, books.size()));
        result.put("page", safePage);
        result.put("limit", safeLimit);
        result.put("books", books);
        return result;
    }

    /**
     * 获取某一本书在 Project Gutenberg 上可下载的文件列表。
     */
    public Map<String, Object> files(String identifier) throws IOException {
        String id = identifier == null ? "" : identifier.trim();
        if (id.isEmpty() || !id.matches("\\d+")) {
            throw new IllegalArgumentException("资源标识不合法");
        }

        Document feed = parseXml(getBody(BOOK_OPDS + id + ".opds", "application/atom+xml"));
        List<Element> entries = childElements(feed.getDocumentElement(), "entry");
        if (entries.isEmpty()) {
            throw new IllegalArgumentException("该资源没有开放下载文件");
        }

        String title = childText(entries.get(0), "title");
        String author = childText(entries.get(0), "author");
        String coverUrl = null;
        List<Map<String, Object>> downloads = new ArrayList<>();

        for (Element entry : entries) {
            if (coverUrl == null) {
                coverUrl = linkHref(entry, "http://opds-spec.org/image");
            }
            for (Element link : childElements(entry, "link")) {
                String rel = link.getAttribute("rel");
                String href = link.getAttribute("href");
                String type = link.getAttribute("type");
                String label = link.getAttribute("title");
                if (!"http://opds-spec.org/acquisition".equals(rel) || href.isEmpty()) {
                    continue;
                }
                Map<String, Object> item = new LinkedHashMap<>();
                item.put("name", downloadName(href, label));
                item.put("format", label);
                item.put("type", downloadType(href, type));
                item.put("size", parseLong(link.getAttribute("length")));
                item.put("url", absoluteUrl(href));
                downloads.add(item);
            }
        }

        if (downloads.isEmpty()) {
            throw new IllegalArgumentException("该资源没有开放下载文件");
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("identifier", id);
        result.put("title", title);
        result.put("author", author);
        result.put("coverUrl", coverUrl == null ? null : absoluteUrl(coverUrl));
        result.put("downloads", downloads);
        return result;
    }

    private Map<String, Object> toBook(Element entry) {
        String idUrl = childText(entry, "id");
        if (idUrl == null || idUrl.isEmpty()) {
            return null;
        }
        Matcher matcher = BOOK_ID.matcher(idUrl);
        if (!matcher.find()) {
            return null;
        }
        String id = matcher.group(1);
        String content = childText(entry, "content");
        String author = null;
        if (content != null) {
            Matcher lineMatcher = AUTHOR_LINE.matcher(content.trim());
            if (lineMatcher.matches()) {
                author = lineMatcher.group(1);
            }
        }

        Map<String, Object> book = new LinkedHashMap<>();
        book.put("id", id);
        book.put("title", childText(entry, "title"));
        book.put("author", author);
        book.put("coverUrl", coverUrl(id));
        book.put("access", "public");
        book.put("downloadable", true);
        book.put("identifier", id);
        book.put("detailUrl", GUTENBERG + "/ebooks/" + id);
        return book;
    }

    private long total(Document feed, int currentPageSize) {
        NodeList nodes = feed.getElementsByTagName("*");
        for (int i = 0; i < nodes.getLength(); i++) {
            Element element = (Element) nodes.item(i);
            if ("totalResults".equals(element.getLocalName()) || "totalResults".equals(element.getNodeName())) {
                Long value = parseLong(element.getTextContent());
                if (value != null) {
                    return value;
                }
            }
        }
        // OPDS 搜索结果未显式输出 totalResults；再查 HTML 元数据，失败则退化为当前页数量。
        if (lastQuery == null || lastQuery.isEmpty()) {
            return currentPageSize;
        }
        try {
            String url = SEARCH_HTML + "?query=" + URLEncoder.encode(lastQuery, StandardCharsets.UTF_8.name());
            Matcher matcher = TOTAL_RESULTS.matcher(getBody(url, "text/html"));
            if (matcher.find()) {
                Long value = parseLong(matcher.group(1));
                if (value != null) {
                    return value;
                }
            }
        } catch (Exception ignored) {
            // 统计数量是增强信息，获取失败不影响搜索结果。
        }
        return currentPageSize;
    }

    private String coverUrl(String id) {
        // OPDS 搜索条目的缩略图是 data URI，列表页使用 Gutenberg 稳定的中等尺寸封面。
        return GUTENBERG + "/cache/epub/" + id + "/pg" + id + ".cover.medium.jpg";
    }

    private String downloadName(String href, String label) {
        String path = URI.create(href).getPath();
        String name = path.substring(path.lastIndexOf('/') + 1);
        return name.isEmpty() ? label : name;
    }

    private String downloadType(String href, String mime) {
        String lower = href.toLowerCase();
        if (lower.endsWith(".epub") || lower.endsWith(".epub3")) return "EPUB";
        if (lower.endsWith(".mobi") || lower.endsWith(".azw") || lower.endsWith(".azw3")
                || lower.contains("kindle") || lower.contains(".kf8")) return "MOBI";
        if (lower.endsWith(".txt")) return "TXT";
        if (lower.endsWith(".pdf")) return "PDF";
        if (lower.endsWith(".zip")) return "ZIP";
        if (mime != null && mime.contains("epub")) return "EPUB";
        return "FILE";
    }

    private String absoluteUrl(String href) {
        if (href == null || href.isEmpty() || href.startsWith("http://")
                || href.startsWith("https://") || href.startsWith("data:")) {
            return href;
        }
        return GUTENBERG + (href.startsWith("/") ? href : "/" + href);
    }

    private List<Element> childElements(Element parent, String localName) {
        List<Element> result = new ArrayList<>();
        NodeList children = parent.getChildNodes();
        for (int i = 0; i < children.getLength(); i++) {
            Node node = children.item(i);
            if (node instanceof Element && localName.equals(node.getNodeName())) {
                result.add((Element) node);
            }
        }
        return result;
    }

    private String childText(Element parent, String localName) {
        List<Element> children = childElements(parent, localName);
        if (children.isEmpty()) {
            return null;
        }
        // OPDS author 是 <author><name>...</name></author>
        if ("author".equals(localName)) {
            List<Element> names = childElements(children.get(0), "name");
            return names.isEmpty() ? children.get(0).getTextContent() : names.get(0).getTextContent();
        }
        return children.get(0).getTextContent().trim();
    }

    private String linkHref(Element entry, String rel) {
        for (Element link : childElements(entry, "link")) {
            if (rel.equals(link.getAttribute("rel"))) {
                String href = link.getAttribute("href");
                return href.isEmpty() ? null : absoluteUrl(href);
            }
        }
        return null;
    }

    private Document parseXml(String xml) throws IOException {
        try (InputStream stream = new ByteArrayInputStream(xml.getBytes(StandardCharsets.UTF_8))) {
            DocumentBuilder builder = documentBuilderFactory.newDocumentBuilder();
            return builder.parse(stream);
        } catch (Exception e) {
            throw new IOException("上游数据解析失败", e);
        }
    }

    private String getBody(String url, String accept) throws IOException {
        HttpURLConnection connection = null;
        try {
            connection = (HttpURLConnection) URI.create(url).toURL().openConnection();
            connection.setConnectTimeout(HTTP_TIMEOUT);
            connection.setReadTimeout(HTTP_TIMEOUT);
            connection.setRequestProperty("User-Agent", userAgent);
            connection.setRequestProperty("Accept", accept);
            connection.setRequestMethod("GET");
            int status = connection.getResponseCode();
            String body = readBody(status >= 400 ? connection.getErrorStream() : connection.getInputStream());
            if (status != 200) {
                throw new IOException("上游服务返回 " + status);
            }
            return body;
        } finally {
            if (connection != null) {
                connection.disconnect();
            }
        }
    }

    private String readBody(InputStream stream) throws IOException {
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

    private Long parseLong(String value) {
        if (value == null || value.trim().isEmpty()) {
            return null;
        }
        try {
            return Long.parseLong(value.trim());
        } catch (NumberFormatException ignored) {
            return null;
        }
    }
}

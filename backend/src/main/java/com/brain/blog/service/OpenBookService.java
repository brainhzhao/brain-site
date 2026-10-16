package com.brain.blog.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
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
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 开放电子书聚合搜索服务。
 *
 * 当前聚合三个公版 / 开放访问数据源：
 * 1. Project Gutenberg：英文公版书，OPDS，EPUB / Kindle 直链。
 * 2. 书格 Shuge.org：中文古籍与公版数字图书馆，OpenList 文件索引，PDF 直链。
 * 3. GitHub：开放电子书 / 文本仓库，提供仓库 ZIP 直链。
 *
 * 本站只做搜索与直链展示，不代理、不存储第三方文件。
 */
@Service
public class OpenBookService {

    private static final String GUTENBERG = "https://www.gutenberg.org";
    private static final String GUTENBERG_SEARCH_OPDS = GUTENBERG + "/ebooks/search.opds/";
    private static final String GUTENBERG_BOOK_OPDS = GUTENBERG + "/ebooks/";
    private static final String GUTENBERG_SEARCH_HTML = GUTENBERG + "/ebooks/search/";
    private static final String SHUGE = "https://shuge.hanjihebi.com";
    private static final String SHUGE_SEARCH = SHUGE + "/api/fs/search";
    private static final String SHUGE_GET = SHUGE + "/api/fs/get";
    private static final String SHUGE_ROOT = "/书格网站资源";
    private static final String GITHUB_API = "https://api.github.com";
    private static final String GITHUB = "https://github.com";
    private static final String GUTENBERG_PREFIX = "gutenberg:";
    private static final String SHUGE_PREFIX = "shuge:";
    private static final String GITHUB_PREFIX = "github:";
    private static final int HTTP_TIMEOUT = 15000;
    private static final int MAX_LIMIT = 50;
    private static final Pattern BOOK_ID = Pattern.compile("/ebooks/(\\d+)");
    private static final Pattern AUTHOR_LINE = Pattern.compile("^(.+?)(?:\\s+\\d+ downloads)?$");
    private static final Pattern TOTAL_RESULTS = Pattern.compile("<meta\\s+name=\"totalResults\"\\s+content=\"(\\d+)\"");

    private final DocumentBuilderFactory documentBuilderFactory;
    private final ObjectMapper objectMapper;
    private final String userAgent;

    public OpenBookService(@Value("${openbook.user-agent:brain-site/1.0 (open ebook search client)}") String userAgent) {
        this.userAgent = userAgent;
        this.objectMapper = new ObjectMapper();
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
     * 并行搜索多个开放电子书数据源，统一返回书目列表。
     */
    public Map<String, Object> search(String keyword, Integer page, Integer limit) throws IOException {
        String kw = keyword == null ? "" : keyword.trim();
        if (kw.isEmpty()) {
            throw new IllegalArgumentException("请输入搜索关键词");
        }

        int safePage = page == null ? 1 : Math.max(1, page);
        int safeLimit = limit == null ? 20 : Math.min(MAX_LIMIT, Math.max(1, limit));

        SearchTask gutenbergTask = new SearchTask(() -> searchGutenberg(kw, safePage, safeLimit));
        SearchTask shugeTask = new SearchTask(() -> searchShuge(kw, safePage, safeLimit));
        SearchTask githubTask = new SearchTask(() -> searchGithub(kw, safePage, safeLimit));
        gutenbergTask.start();
        shugeTask.start();
        githubTask.start();

        List<Map<String, Object>> books = new ArrayList<>();
        int gutenbergTotal = 0;
        int shugeTotal = 0;
        int githubTotal = 0;
        String sourceError = null;
        SearchTask[] tasks = {gutenbergTask, shugeTask, githubTask};

        for (SearchTask task : tasks) {
            try {
                Map<String, Object> result = task.get();
                if (result == null) {
                    continue;
                }
                List<Map<String, Object>> sourceBooks = (List<Map<String, Object>>) result.get("books");
                if (sourceBooks != null) {
                    books.addAll(sourceBooks);
                }
                Long total = (Long) result.get("total");
                int count = total == null ? 0 : total.intValue();
                String source = String.valueOf(result.get("source"));
                if ("gutenberg".equals(source)) {
                    gutenbergTotal = count;
                } else if ("shuge".equals(source)) {
                    shugeTotal = count;
                } else {
                    githubTotal = count;
                }
            } catch (Exception e) {
                sourceError = e.getMessage();
            }
        }

        if (books.isEmpty() && gutenbergTotal == 0 && shugeTotal == 0 && githubTotal == 0
                && gutenbergTask.failed() && shugeTask.failed() && githubTask.failed()) {
            throw new IOException("开放书库暂时不可用，请稍后重试", gutenbergTask.error());
        }

        books.sort((a, b) -> Long.compare(number(b.get("score")), number(a.get("score"))));
        // GitHub 返回过滤后的当页数量，不参与全量分页；分页仍以 Gutenberg / 书格为准。
        int maxSourceTotal = Math.max(gutenbergTotal, shugeTotal);
        int totalPages = (maxSourceTotal + safeLimit - 1) / safeLimit;

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("total", gutenbergTotal + shugeTotal + githubTotal);
        result.put("gutenbergTotal", gutenbergTotal);
        result.put("shugeTotal", shugeTotal);
        result.put("githubTotal", githubTotal);
        result.put("page", safePage);
        result.put("limit", safeLimit);
        result.put("totalPages", Math.max(1, totalPages));
        result.put("sourceError", sourceError);
        result.put("books", books);
        return result;
    }

    /**
     * 获取某一本书的可下载文件列表。identifier 由 source:gutenberg-id 或 source:路径 组成。
     */
    public Map<String, Object> files(String identifier) throws IOException {
        String id = identifier == null ? "" : identifier.trim();
        if (id.startsWith(GUTENBERG_PREFIX)) {
            return gutenbergFiles(id.substring(GUTENBERG_PREFIX.length()));
        }
        if (id.startsWith(SHUGE_PREFIX)) {
            return shugeFiles(id.substring(SHUGE_PREFIX.length()));
        }
        if (id.startsWith(GITHUB_PREFIX)) {
            return githubFiles(id.substring(GITHUB_PREFIX.length()));
        }
        throw new IllegalArgumentException("资源标识不合法");
    }

    private Map<String, Object> searchGutenberg(String keyword, int page, int limit) throws IOException {
        int offset = (page - 1) * limit + 1;
        String url = GUTENBERG_SEARCH_OPDS + "?query="
                + URLEncoder.encode(keyword, StandardCharsets.UTF_8.name()) + "&start_index=" + offset;
        Document feed = parseXml(getBody(url, "application/atom+xml"));
        List<Map<String, Object>> books = new ArrayList<>();
        for (Element entry : childElements(feed.getDocumentElement(), "entry")) {
            Map<String, Object> book = gutenbergBook(entry);
            if (book != null) {
                books.add(book);
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("source", "gutenberg");
        result.put("total", gutenbergTotal(feed, books.size(), keyword));
        result.put("books", books);
        return result;
    }

    private Map<String, Object> searchShuge(String keyword, int page, int limit) throws IOException {
        String body = "{\"parent\":\"" + json(SHUGE_ROOT) + "\",\"keywords\":\"" + json(keyword)
                + "\",\"page\":" + page + ",\"per_page\":" + limit + "}";
        JsonNode root = postJson(SHUGE_SEARCH, body);
        JsonNode data = root.path("data");
        if (root.has("code") && root.path("code").asInt() != 200) {
            throw new IOException(root.path("message").asText("书格搜索失败"));
        }

        List<Map<String, Object>> books = new ArrayList<>();
        for (JsonNode item : data.path("content")) {
            if (item.path("is_dir").asBoolean(true)) {
                continue;
            }
            String name = item.path("name").asText("");
            String parent = item.path("parent").asText("");
            String path = (parent.endsWith("/") ? parent : parent + "/") + name;
            Map<String, Object> book = new LinkedHashMap<>();
            book.put("id", SHUGE_PREFIX + path);
            book.put("title", cleanTitle(name));
            book.put("author", null);
            book.put("coverUrl", null);
            book.put("access", "public");
            book.put("downloadable", true);
            book.put("identifier", SHUGE_PREFIX + path);
            book.put("detailUrl", SHUGE + "/?path=" + URLEncoder.encode(parent, StandardCharsets.UTF_8.name()));
            book.put("source", "shuge");
            book.put("sourceName", "书格");
            book.put("format", fileFormat(name));
            book.put("size", item.path("size").asLong());
            book.put("score", score(keyword, name) + 2);
            books.add(book);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("source", "shuge");
        result.put("total", data.path("total").asLong());
        result.put("books", books);
        return result;
    }

    private Map<String, Object> searchGithub(String keyword, int page, int limit) throws IOException {
        String query = keyword + " in:name,description,topics";
        String url = GITHUB_API + "/search/repositories?"
                + "q=" + URLEncoder.encode(query, StandardCharsets.UTF_8.name())
                + "&page=" + page + "&per_page=" + limit;
        JsonNode root = getJson(url);

        List<Map<String, Object>> books = new ArrayList<>();
        for (JsonNode item : root.path("items")) {
            String fullName = item.path("full_name").asText("");
            if (fullName.isEmpty() || !githubBookMatches(keyword, item)) {
                continue;
            }
            Map<String, Object> book = new LinkedHashMap<>();
            book.put("id", GITHUB_PREFIX + fullName);
            book.put("title", githubTitle(fullName, item));
            book.put("author", item.path("owner").path("login").asText(null));
            book.put("coverUrl", null);
            book.put("access", "public");
            book.put("downloadable", true);
            book.put("identifier", GITHUB_PREFIX + fullName);
            book.put("detailUrl", item.path("html_url").asText(GITHUB + "/" + fullName));
            book.put("source", "github");
            book.put("sourceName", "GitHub");
            book.put("format", "REPO");
            book.put("size", (long) item.path("size").asInt() * 1024);
            book.put("score", githubScore(keyword, item));
            books.add(book);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("source", "github");
        // GitHub 原始 total_count 噪音极大，这里返回过滤后的当页仓库数。
        result.put("total", (long) books.size());
        result.put("books", books);
        return result;
    }

    /**
     * GitHub 仓库搜索噪音较大（大量论文 / NLP 项目）。只保留名称、描述或主题
     * 中明确包含完整关键词，且看起来像电子书 / 全集 / 文本资源的仓库。
     */
    private boolean githubBookMatches(String keyword, JsonNode item) {
        String name = item.path("name").asText("").toLowerCase(Locale.ROOT);
        String description = item.path("description").asText("").toLowerCase(Locale.ROOT);
        String topics = item.path("topics").toString().toLowerCase(Locale.ROOT);
        String fullName = item.path("full_name").asText("").toLowerCase(Locale.ROOT);
        String haystack = name + "\n" + description + "\n" + topics + "\n" + fullName;
        String kw = keyword.toLowerCase(Locale.ROOT);
        if (!haystack.contains(kw)) {
            return false;
        }
        if (haystack.contains("论文") || haystack.contains("paper")
                || haystack.contains("nlp") || haystack.contains("知识图谱")
                || haystack.contains("knowledge graph") || haystack.contains("analysis")
                || haystack.contains("数据集") || haystack.contains("生成器")
                || haystack.contains("generator") || haystack.contains("机器人")
                || haystack.contains("robot") || haystack.contains("追番")
                || haystack.contains("选修课") || haystack.contains("大作业")
                || haystack.contains("课程") || haystack.contains("教材")
                || haystack.contains("教程") || haystack.contains("面试")
                || haystack.contains("interview") || haystack.contains("gpt")
                || haystack.contains("llm") || haystack.contains("skill")
                || haystack.contains("search") || haystack.contains("检索")
                || haystack.contains("问答") || haystack.contains("dataset")
                || haystack.contains("app") || haystack.contains("客户端")
                || haystack.contains("android") || haystack.contains("ios")
                || haystack.contains("到底") || haystack.contains("我是")) {
            return false;
        }
        return haystack.contains("电子书") || haystack.contains("ebook") || haystack.contains("epub")
                || haystack.contains("pdf") || haystack.contains("txt") || haystack.contains("全集")
                || haystack.contains("文集") || haystack.contains("整理") || haystack.contains("公版")
                || haystack.contains("脂评本") || haystack.contains("评点")
                || haystack.contains("排版") || haystack.contains("纯文本") || haystack.contains("原文")
                || githubRepoLooksLikeBook(fullName);
    }

    private String githubTitle(String fullName, JsonNode item) {
        String description = item.path("description").asText("");
        if (!description.isEmpty()) {
            return description.replaceAll("\\s+", " ").trim();
        }
        return fullName;
    }

    private boolean githubRepoLooksLikeBook(String fullName) {
        String lower = fullName.toLowerCase(Locale.ROOT);
        return lower.contains("ebook") || lower.contains("epub") || lower.contains("book")
                || lower.contains("txt") || lower.contains("literary") || lower.contains("gutenberg")
                || lower.contains("luxun") || lower.contains("hongloumeng") || lower.contains("hlm")
                || lower.contains("works") || lower.contains("collection");
    }

    private long githubScore(String keyword, JsonNode item) {
        String haystack = (item.path("name").asText("") + " " + item.path("description").asText(""))
                .toLowerCase(Locale.ROOT);
        long score = haystack.contains(keyword.toLowerCase(Locale.ROOT)) ? 1 : 0;
        long stars = item.path("stargazers_count").asLong();
        return score + Math.min(stars / 100, 2);
    }

    private Map<String, Object> gutenbergFiles(String id) throws IOException {
        if (id.isEmpty() || !id.matches("\\d+")) {
            throw new IllegalArgumentException("资源标识不合法");
        }
        Document feed = parseXml(getBody(GUTENBERG_BOOK_OPDS + id + ".opds", "application/atom+xml"));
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
        result.put("identifier", GUTENBERG_PREFIX + id);
        result.put("title", title);
        result.put("author", author);
        result.put("coverUrl", coverUrl == null ? null : absoluteUrl(coverUrl));
        result.put("downloads", downloads);
        return result;
    }

    private Map<String, Object> shugeFiles(String path) throws IOException {
        if (path.isEmpty() || !path.startsWith("/")) {
            throw new IllegalArgumentException("资源标识不合法");
        }
        String body = "{\"path\":\"" + json(path) + "\"}";
        JsonNode data = postJson(SHUGE_GET, body).path("data");
        String rawUrl = data.path("raw_url").asText("");
        if (rawUrl.isEmpty()) {
            throw new IllegalArgumentException("该资源没有开放下载文件");
        }

        List<Map<String, Object>> downloads = new ArrayList<>();
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("name", data.path("name").asText(cleanTitle(path)));
        item.put("format", "PDF");
        item.put("type", fileFormat(data.path("name").asText(path)));
        item.put("size", data.path("size").asLong());
        item.put("url", rawUrl);
        downloads.add(item);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("identifier", SHUGE_PREFIX + path);
        result.put("title", cleanTitle(data.path("name").asText(path)));
        result.put("author", null);
        result.put("coverUrl", null);
        result.put("downloads", downloads);
        return result;
    }

    private Map<String, Object> githubFiles(String fullName) throws IOException {
        if (fullName.isEmpty() || !fullName.matches("[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+")) {
            throw new IllegalArgumentException("资源标识不合法");
        }
        JsonNode repo = getJson(GITHUB_API + "/repos/" + fullName);
        String branch = repo.path("default_branch").asText("main");
        if (branch.isEmpty()) {
            branch = "main";
        }

        List<Map<String, Object>> downloads = new ArrayList<>();
        Map<String, Object> zip = new LinkedHashMap<>();
        zip.put("name", fullName + "-" + branch + ".zip");
        zip.put("format", "ZIP");
        zip.put("type", "ZIP");
        zip.put("size", (long) repo.path("size").asInt() * 1024);
        zip.put("url", GITHUB + "/" + fullName + "/archive/refs/heads/" + URLEncoder.encode(branch, StandardCharsets.UTF_8.name()) + ".zip");
        downloads.add(zip);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("identifier", GITHUB_PREFIX + fullName);
        result.put("title", repo.path("name").asText(fullName));
        result.put("author", repo.path("owner").path("login").asText(null));
        result.put("coverUrl", null);
        result.put("downloads", downloads);
        return result;
    }

    private Map<String, Object> gutenbergBook(Element entry) {
        String idUrl = childText(entry, "id");
        if (idUrl == null || idUrl.isEmpty()) {
            return null;
        }
        Matcher matcher = BOOK_ID.matcher(idUrl);
        if (!matcher.find()) {
            return null;
        }
        String id = matcher.group(1);
        String title = childText(entry, "title");
        String content = childText(entry, "content");
        String author = null;
        if (content != null) {
            Matcher lineMatcher = AUTHOR_LINE.matcher(content.trim());
            if (lineMatcher.matches()) {
                author = lineMatcher.group(1);
            }
        }

        Map<String, Object> book = new LinkedHashMap<>();
        book.put("id", GUTENBERG_PREFIX + id);
        book.put("title", title);
        book.put("author", author);
        book.put("coverUrl", GUTENBERG + "/cache/epub/" + id + "/pg" + id + ".cover.medium.jpg");
        book.put("access", "public");
        book.put("downloadable", true);
        book.put("identifier", GUTENBERG_PREFIX + id);
        book.put("detailUrl", GUTENBERG + "/ebooks/" + id);
        book.put("source", "gutenberg");
        book.put("sourceName", "Project Gutenberg");
        book.put("score", 2);
        return book;
    }

    private long gutenbergTotal(Document feed, int currentPageSize, String keyword) {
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
        try {
            String url = GUTENBERG_SEARCH_HTML + "?query="
                    + URLEncoder.encode(keyword, StandardCharsets.UTF_8.name());
            Matcher matcher = TOTAL_RESULTS.matcher(getBody(url, "text/html"));
            if (matcher.find()) {
                Long value = parseLong(matcher.group(1));
                if (value != null) {
                    return value;
                }
            }
        } catch (Exception ignored) {
            // 统计数量是增强信息，失败不影响搜索。
        }
        return currentPageSize;
    }

    private long score(String keyword, String title) {
        String k = keyword.toLowerCase(Locale.ROOT);
        String t = title.toLowerCase(Locale.ROOT);
        if (t.contains(k)) {
            return t.startsWith(k) ? 5 : 4;
        }
        return 3;
    }

    private String cleanTitle(String filename) {
        String title = filename;
        int dot = title.lastIndexOf('.');
        if (dot > 0) {
            title = title.substring(0, dot);
        }
        return title.replace('_', ' ').replace(".pdf", "");
    }

    private String fileFormat(String name) {
        String lower = name.toLowerCase(Locale.ROOT);
        int dot = lower.lastIndexOf('.');
        String ext = dot < 0 ? "" : lower.substring(dot + 1);
        if ("pdf".equals(ext)) return "PDF";
        if ("epub".equals(ext) || "epub3".equals(ext)) return "EPUB";
        if ("mobi".equals(ext) || "azw".equals(ext) || "azw3".equals(ext)) return "MOBI";
        if ("txt".equals(ext)) return "TXT";
        if ("zip".equals(ext)) return "ZIP";
        if ("rar".equals(ext) || "7z".equals(ext)) return "ARCHIVE";
        return ext.isEmpty() ? "FILE" : ext.toUpperCase(Locale.ROOT);
    }

    private String downloadName(String href, String label) {
        String path = URI.create(href).getPath();
        String name = path.substring(path.lastIndexOf('/') + 1);
        return name.isEmpty() ? label : name;
    }

    private String downloadType(String href, String mime) {
        String lower = href.toLowerCase(Locale.ROOT);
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

    private JsonNode getJson(String url) throws IOException {
        return objectMapper.readTree(getBody(url, "application/vnd.github+json"));
    }

    private JsonNode postJson(String url, String body) throws IOException {
        HttpURLConnection connection = null;
        try {
            connection = (HttpURLConnection) URI.create(url).toURL().openConnection();
            connection.setConnectTimeout(HTTP_TIMEOUT);
            connection.setReadTimeout(HTTP_TIMEOUT);
            connection.setRequestMethod("POST");
            connection.setDoOutput(true);
            connection.setRequestProperty("User-Agent", userAgent);
            connection.setRequestProperty("Accept", "application/json");
            connection.setRequestProperty("Content-Type", "application/json;charset=UTF-8");
            try (OutputStream output = connection.getOutputStream()) {
                output.write(body.getBytes(StandardCharsets.UTF_8));
            }
            int status = connection.getResponseCode();
            String response = readBody(status >= 400 ? connection.getErrorStream() : connection.getInputStream());
            if (status != 200) {
                throw new IOException("上游服务返回 " + status);
            }
            return objectMapper.readTree(response);
        } catch (IOException e) {
            throw e;
        } catch (Exception e) {
            throw new IOException("上游数据解析失败", e);
        } finally {
            if (connection != null) {
                connection.disconnect();
            }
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

    private long number(Object value) {
        if (value instanceof Number) {
            return ((Number) value).longValue();
        }
        try {
            return Long.parseLong(String.valueOf(value));
        } catch (Exception e) {
            return 0;
        }
    }

    private Long parseLong(String value) {
        if (value == null || value.trim().isEmpty()) {
            return null;
        }
        try {
            return Long.parseLong(value.trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private String json(String value) {
        if (value == null) {
            return "";
        }
        try {
            String encoded = objectMapper.writeValueAsString(value);
            return encoded.substring(1, encoded.length() - 1);
        } catch (Exception e) {
            throw new IllegalArgumentException("关键词处理失败", e);
        }
    }

    /**
     * 后端服务搜索线程。一个源失败时，只要另一个源成功，仍返回可用结果。
     */
    private static class SearchTask extends Thread {
        private final SupplierWithIOException<Map<String, Object>> supplier;
        private Map<String, Object> result;
        private Exception error;

        private SearchTask(SupplierWithIOException<Map<String, Object>> supplier) {
            this.supplier = supplier;
        }

        @Override
        public void run() {
            try {
                result = supplier.get();
            } catch (Exception e) {
                error = e;
            }
        }

        private Map<String, Object> get() throws Exception {
            join();
            if (error != null) {
                throw error;
            }
            return result;
        }

        private boolean failed() {
            return error != null;
        }

        private Exception error() {
            return error;
        }
    }

    private interface SupplierWithIOException<T> {
        T get() throws IOException;
    }
}

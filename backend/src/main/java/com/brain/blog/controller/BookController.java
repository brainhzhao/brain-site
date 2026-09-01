package com.brain.blog.controller;

import com.brain.blog.common.Result;
import com.brain.blog.entity.Book;
import com.brain.blog.service.BookService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/book")
public class BookController {

    @Autowired
    private BookService bookService;

    /**
     * 获取所有书籍列表（书架用）
     */
    @GetMapping("/list")
    public Result<List<Book>> list() {
        return Result.success(bookService.getAllBooks());
    }

    /**
     * 按关键词搜索书籍（标题/作者/标签/简介 LIKE 匹配）
     */
    @GetMapping("/search")
    public Result<List<Book>> search(@RequestParam(required = false) String keyword) {
        return Result.success(bookService.searchBooks(keyword));
    }

    /**
     * 获取某本书的人物关系图数据
     */
    @GetMapping("/{bookId}/characters")
    public Result<Map<String, Object>> getCharacters(@PathVariable Long bookId) {
        return Result.success(bookService.getCharacterGraph(bookId));
    }

    /**
     * 获取某本书的时间线数据
     */
    @GetMapping("/{bookId}/timeline")
    public Result<Map<String, Object>> getTimeline(@PathVariable Long bookId) {
        return Result.success(bookService.getTimeline(bookId));
    }
}

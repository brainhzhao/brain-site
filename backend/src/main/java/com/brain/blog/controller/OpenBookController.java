package com.brain.blog.controller;

import com.brain.blog.common.Result;
import com.brain.blog.service.OpenBookService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/open-book")
public class OpenBookController {

    @Autowired
    private OpenBookService openBookService;

    /**
     * 搜索全网开放电子书资源
     */
    @GetMapping("/search")
    public Result<Map<String, Object>> search(
            @RequestParam String keyword,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer limit) throws Exception {
        return Result.success(openBookService.search(keyword, page, limit));
    }

    /**
     * 获取 Internet Archive 资源的可下载文件列表
     */
    @GetMapping("/files")
    public Result<Map<String, Object>> files(@RequestParam String identifier) throws Exception {
        return Result.success(openBookService.files(identifier));
    }
}

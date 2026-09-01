package com.brain.blog.controller;

import com.brain.blog.common.Result;
import com.brain.blog.service.ArticleService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/stats")
public class StatsController {

    @Autowired
    private ArticleService articleService;

    /**
     * 获取博客统计数据
     */
    @GetMapping
    public Result<Map<String, Object>> getStats() {
        Map<String, Object> stats = new HashMap<>();
        stats.put("articleCount", articleService.getArticleCount());
        stats.put("totalViews", articleService.getTotalViews());
        return Result.success(stats);
    }
}

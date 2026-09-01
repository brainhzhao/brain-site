package com.brain.blog.controller;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.brain.blog.common.PageRequest;
import com.brain.blog.common.Result;
import com.brain.blog.entity.Article;
import com.brain.blog.service.ArticleService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/article")
public class ArticleController {

    @Autowired
    private ArticleService articleService;

    /**
     * 分页查询文章列表
     */
    @GetMapping("/list")
    public Result<IPage<Article>> list(PageRequest pageRequest) {
        return Result.success(articleService.getArticlePage(pageRequest));
    }

    /**
     * 获取文章详情
     */
    @GetMapping("/{id}")
    public Result<Article> detail(@PathVariable Long id) {
        Article article = articleService.getArticleDetail(id);
        if (article == null) {
            return Result.error("文章不存在");
        }
        return Result.success(article);
    }

    /**
     * 创建文章
     */
    @PostMapping
    public Result<Article> create(@RequestBody Article article) {
        if (article.getViewCount() == null) {
            article.setViewCount(0);
        }
        if (article.getLikeCount() == null) {
            article.setLikeCount(0);
        }
        if (article.getStatus() == null) {
            article.setStatus(1);
        }
        if (article.getDeleted() == null) {
            article.setDeleted(0);
        }
        articleService.save(article);
        return Result.success(article);
    }

    /**
     * 更新文章
     */
    @PutMapping("/{id}")
    public Result<Void> update(@PathVariable Long id, @RequestBody Article article) {
        article.setId(id);
        articleService.updateById(article);
        return Result.success();
    }

    /**
     * 删除文章
     */
    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        articleService.removeById(id);
        return Result.success();
    }

    /**
     * 点赞文章
     */
    @PostMapping("/{id}/like")
    public Result<Void> like(@PathVariable Long id) {
        articleService.likeArticle(id);
        return Result.success();
    }
}

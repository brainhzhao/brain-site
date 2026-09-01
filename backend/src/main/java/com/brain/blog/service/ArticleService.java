package com.brain.blog.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.brain.blog.common.PageRequest;
import com.brain.blog.entity.Article;
import com.brain.blog.mapper.ArticleMapper;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

@Service
public class ArticleService extends ServiceImpl<ArticleMapper, Article> {

    public IPage<Article> getArticlePage(PageRequest pageRequest) {
        Page<Article> page = new Page<>(pageRequest.getPageNum(), pageRequest.getPageSize());
        LambdaQueryWrapper<Article> wrapper = new LambdaQueryWrapper<>();

        // 只查询已发布的文章
        wrapper.eq(Article::getStatus, 1);

        // 关键词搜索
        if (StringUtils.hasText(pageRequest.getKeyword())) {
            wrapper.and(w -> w
                    .like(Article::getTitle, pageRequest.getKeyword())
                    .or()
                    .like(Article::getSummary, pageRequest.getKeyword())
            );
        }

        // 分类筛选
        if (StringUtils.hasText(pageRequest.getCategory())) {
            wrapper.eq(Article::getCategory, pageRequest.getCategory());
        }

        // 按创建时间倒序
        wrapper.orderByDesc(Article::getCreateTime);

        // 不查询content字段（列表页不需要）
        wrapper.select(Article::getId, Article::getTitle, Article::getSummary,
                Article::getCoverImage, Article::getCategory, Article::getTags,
                Article::getViewCount, Article::getLikeCount, Article::getCreateTime);

        return this.page(page, wrapper);
    }

    public Article getArticleDetail(Long id) {
        Article article = this.getById(id);
        if (article != null) {
            // 增加浏览次数
            article.setViewCount(article.getViewCount() + 1);
            this.updateById(article);
        }
        return article;
    }

    public boolean likeArticle(Long id) {
        Article article = this.getById(id);
        if (article != null) {
            article.setLikeCount(article.getLikeCount() + 1);
            return this.updateById(article);
        }
        return false;
    }

    public long getArticleCount() {
        LambdaQueryWrapper<Article> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Article::getStatus, 1);
        return this.count(wrapper);
    }

    public long getTotalViews() {
        // 使用MyBatis Plus的list然后Java计算
        LambdaQueryWrapper<Article> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Article::getStatus, 1);
        wrapper.select(Article::getViewCount);
        return this.list(wrapper).stream()
                .mapToLong(a -> a.getViewCount() != null ? a.getViewCount() : 0)
                .sum();
    }
}

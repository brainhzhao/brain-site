package com.brain.blog.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.brain.blog.entity.Article;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface ArticleMapper extends BaseMapper<Article> {
}

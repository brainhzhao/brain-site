package com.brain.blog.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.brain.blog.entity.*;
import com.brain.blog.mapper.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class BookService extends ServiceImpl<BookMapper, Book> {

    @Autowired
    private BookCharacterMapper characterMapper;

    @Autowired
    private CharacterRelationMapper relationMapper;

    @Autowired
    private CharacterGroupMapper groupMapper;

    @Autowired
    private TimelineEventMapper eventMapper;

    @Autowired
    private TimelineEraMapper eraMapper;

    /**
     * 获取所有可见书籍
     */
    public List<Book> getAllBooks() {
        LambdaQueryWrapper<Book> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Book::getStatus, 1);
        wrapper.orderByAsc(Book::getSortOrder);
        return this.list(wrapper);
    }

    /**
     * 按关键词搜索可见书籍（标题/作者/标签/简介 模糊匹配）。
     * 使用 MyBatis-Plus 参数绑定，避免 SQL 注入。
     */
    public List<Book> searchBooks(String keyword) {
        LambdaQueryWrapper<Book> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Book::getStatus, 1);
        if (keyword != null && !keyword.trim().isEmpty()) {
            String kw = keyword.trim();
            wrapper.and(w -> w.like(Book::getTitle, kw)
                    .or().like(Book::getAuthor, kw)
                    .or().like(Book::getTags, kw)
                    .or().like(Book::getDescription, kw));
        }
        wrapper.orderByAsc(Book::getSortOrder);
        return this.list(wrapper);
    }

    /**
     * 获取某本书的人物关系图数据（人物+关系+分组）
     */
    public Map<String, Object> getCharacterGraph(Long bookId) {
        Map<String, Object> result = new HashMap<>();

        // 人物
        LambdaQueryWrapper<BookCharacter> charWrapper = new LambdaQueryWrapper<>();
        charWrapper.eq(BookCharacter::getBookId, bookId);
        charWrapper.orderByAsc(BookCharacter::getSortOrder);
        result.put("characters", characterMapper.selectList(charWrapper));

        // 关系
        LambdaQueryWrapper<CharacterRelation> relWrapper = new LambdaQueryWrapper<>();
        relWrapper.eq(CharacterRelation::getBookId, bookId);
        relWrapper.orderByAsc(CharacterRelation::getSortOrder);
        result.put("relations", relationMapper.selectList(relWrapper));

        // 分组
        LambdaQueryWrapper<CharacterGroup> grpWrapper = new LambdaQueryWrapper<>();
        grpWrapper.eq(CharacterGroup::getBookId, bookId);
        grpWrapper.orderByAsc(CharacterGroup::getSortOrder);
        result.put("groups", groupMapper.selectList(grpWrapper));

        return result;
    }

    /**
     * 获取某本书的时间线数据（纪元+事件）
     */
    public Map<String, Object> getTimeline(Long bookId) {
        Map<String, Object> result = new HashMap<>();

        // 纪元
        LambdaQueryWrapper<TimelineEra> eraWrapper = new LambdaQueryWrapper<>();
        eraWrapper.eq(TimelineEra::getBookId, bookId);
        eraWrapper.orderByAsc(TimelineEra::getSortOrder);
        result.put("eras", eraMapper.selectList(eraWrapper));

        // 事件
        LambdaQueryWrapper<TimelineEvent> eventWrapper = new LambdaQueryWrapper<>();
        eventWrapper.eq(TimelineEvent::getBookId, bookId);
        eventWrapper.orderByAsc(TimelineEvent::getSortOrder);
        result.put("events", eventMapper.selectList(eventWrapper));

        return result;
    }
}

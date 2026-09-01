package com.brain.blog.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.brain.blog.entity.TimelineEvent;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface TimelineEventMapper extends BaseMapper<TimelineEvent> {
}

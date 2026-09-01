package com.brain.blog.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.brain.blog.entity.BookCharacter;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface BookCharacterMapper extends BaseMapper<BookCharacter> {
}

package com.brain.blog.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.brain.blog.entity.Profile;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface ProfileMapper extends BaseMapper<Profile> {
}

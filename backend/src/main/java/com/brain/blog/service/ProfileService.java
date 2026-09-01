package com.brain.blog.service;

import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.brain.blog.entity.Profile;
import com.brain.blog.mapper.ProfileMapper;
import org.springframework.stereotype.Service;

@Service
public class ProfileService extends ServiceImpl<ProfileMapper, Profile> {

    public Profile getProfile() {
        // 获取第一条个人信息
        return this.list().stream().findFirst().orElse(null);
    }

    public boolean saveOrUpdateProfile(Profile profile) {
        Profile existing = getProfile();
        if (existing != null) {
            profile.setId(existing.getId());
            return this.updateById(profile);
        }
        return this.save(profile);
    }
}

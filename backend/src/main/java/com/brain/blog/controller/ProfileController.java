package com.brain.blog.controller;

import com.brain.blog.common.Result;
import com.brain.blog.entity.Profile;
import com.brain.blog.service.ProfileService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/profile")
public class ProfileController {

    @Autowired
    private ProfileService profileService;

    /**
     * 获取个人信息
     */
    @GetMapping
    public Result<Profile> getProfile() {
        return Result.success(profileService.getProfile());
    }

    /**
     * 保存/更新个人信息
     */
    @PostMapping
    public Result<Void> saveProfile(@RequestBody Profile profile) {
        profileService.saveOrUpdateProfile(profile);
        return Result.success();
    }
}

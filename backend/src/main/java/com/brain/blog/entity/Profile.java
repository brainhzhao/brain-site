package com.brain.blog.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@TableName("profile")
public class Profile {

    @TableId(type = IdType.AUTO)
    private Long id;

    private String name;

    private String avatar;

    private String title;

    private String bio;

    private String email;

    private String github;

    private String skills;

    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updateTime;
}

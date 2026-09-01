package com.brain.blog.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;

@Data
@TableName("character_group")
public class CharacterGroup {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long bookId;

    private String code;

    private String label;

    private String color;

    private Integer sortOrder;
}

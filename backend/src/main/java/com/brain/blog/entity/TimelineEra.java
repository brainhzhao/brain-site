package com.brain.blog.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;

@Data
@TableName("timeline_era")
public class TimelineEra {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long bookId;

    private String code;

    private String label;

    private String color;

    private String description;

    private Integer sortOrder;
}

package com.brain.blog.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@TableName("character_relation")
public class CharacterRelation {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long bookId;

    private String sourceCharId;

    private String targetCharId;

    private String label;

    private String type;

    private String books;

    private Integer sortOrder;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createTime;
}

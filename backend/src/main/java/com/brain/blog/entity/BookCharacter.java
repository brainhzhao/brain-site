package com.brain.blog.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@TableName("book_character")
public class BookCharacter {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long bookId;

    private String charId;

    private String name;

    private String groupCode;

    private Integer importance;

    private String books;

    private String description;

    private String bookLabel;

    private Integer sortOrder;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createTime;

    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updateTime;
}

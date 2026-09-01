package com.brain.blog.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@TableName("timeline_event")
public class TimelineEvent {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long bookId;

    private String eventId;

    private String era;

    private String time;

    private String title;

    private String detail;

    private String icon;

    private Integer bookNumber;

    private String characters;

    private Integer sortOrder;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createTime;
}

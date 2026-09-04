package com.brain.blog.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@TableName("heritage_point")
public class HeritagePoint {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long siteId;

    private String name;

    private String area;

    private String category;

    private String description;

    private BigDecimal lng;

    private BigDecimal lat;

    private Integer sortOrder;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createTime;
}

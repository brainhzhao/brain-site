package com.brain.blog.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@TableName("heritage_site")
public class HeritageSite {

    @TableId(type = IdType.AUTO)
    private Long id;

    private String name;

    private String subtitle;

    private String description;

    private String dynasty;

    private String location;

    private BigDecimal centerLng;

    private BigDecimal centerLat;

    private Integer zoom;

    private String coverImage;

    private Integer sortOrder;

    private Integer status;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createTime;

    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updateTime;
}

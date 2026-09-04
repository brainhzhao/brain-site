package com.brain.blog.controller;

import com.brain.blog.common.Result;
import com.brain.blog.entity.HeritagePoint;
import com.brain.blog.entity.HeritageSite;
import com.brain.blog.service.HeritageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 探古地图 - 遗址与坐标点
 */
@RestController
@RequestMapping("/heritage")
public class HeritageController {

    @Autowired
    private HeritageService heritageService;

    /**
     * 遗址列表
     */
    @GetMapping("/sites")
    public Result<List<HeritageSite>> listSites() {
        return Result.success(heritageService.listSites());
    }

    /**
     * 遗址详情
     */
    @GetMapping("/site/{siteId}")
    public Result<HeritageSite> getSite(@PathVariable Long siteId) {
        HeritageSite site = heritageService.getSite(siteId);
        if (site == null) {
            return Result.error(404, "遗址不存在");
        }
        return Result.success(site);
    }

    /**
     * 某遗址下全部坐标点（动态渲染用）
     */
    @GetMapping("/site/{siteId}/points")
    public Result<List<HeritagePoint>> listPoints(@PathVariable Long siteId) {
        return Result.success(heritageService.listPoints(siteId));
    }
}

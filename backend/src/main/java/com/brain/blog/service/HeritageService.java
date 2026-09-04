package com.brain.blog.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.brain.blog.entity.HeritagePoint;
import com.brain.blog.entity.HeritageSite;
import com.brain.blog.mapper.HeritagePointMapper;
import com.brain.blog.mapper.HeritageSiteMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class HeritageService extends ServiceImpl<HeritageSiteMapper, HeritageSite> {

    @Autowired
    private HeritagePointMapper pointMapper;

    /**
     * 遗址列表（仅展示 status=1，按 sort_order 排序）
     */
    public List<HeritageSite> listSites() {
        return list(new LambdaQueryWrapper<HeritageSite>()
                .eq(HeritageSite::getStatus, 1)
                .orderByAsc(HeritageSite::getSortOrder));
    }

    /**
     * 遗址详情
     */
    public HeritageSite getSite(Long id) {
        return getById(id);
    }

    /**
     * 某遗址下全部坐标点（按 sort_order 排序）
     */
    public List<HeritagePoint> listPoints(Long siteId) {
        return pointMapper.selectList(new LambdaQueryWrapper<HeritagePoint>()
                .eq(HeritagePoint::getSiteId, siteId)
                .orderByAsc(HeritagePoint::getSortOrder));
    }
}

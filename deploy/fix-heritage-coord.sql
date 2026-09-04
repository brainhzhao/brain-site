-- ============================================================
-- 建陵坐标修正 SQL
-- ------------------------------------------------------------
-- 问题: 现有坐标 = KML 原始 WGS84 + 固定平移(+0.006048, +0.000467)
--       真 GCJ-02 偏移量随位置非线性变化，固定平移属错误近似，
--       导致全部 66 点偏离标准 GCJ-02 约 203 米(偏东北)，
--       在卫星图上与实际遗迹明显对不上。
-- 修正: 用标准 WGS84->GCJ-02 算法重算，点位向西南移动约 203 米。
-- 影响: heritage_point 66 条 + heritage_site 中心点 1 条。
--       网页版与小程序共用此数据，修正后两端同步生效。
--
-- 执行:
--   mysql -uroot -p blog < fix-heritage-coord.sql
--   或进入 mysql 后: source /path/to/fix-heritage-coord.sql
--
-- 执行前先备份(强烈建议):
--   CREATE TABLE heritage_point_bak_20260902 AS SELECT * FROM heritage_point;
--   CREATE TABLE heritage_site_bak_20260902  AS SELECT * FROM heritage_site;
--
-- 回滚:
--   UPDATE heritage_point p JOIN heritage_point_bak_20260902 b ON p.id=b.id
--     SET p.lng=b.lng, p.lat=b.lat;
--   UPDATE heritage_site s JOIN heritage_site_bak_20260902 b ON s.id=b.id
--     SET s.center_lng=b.center_lng, s.center_lat=b.center_lat;
--
-- 验证(期望值见注释):
--   SELECT COUNT(*) FROM heritage_point WHERE site_id=1;                  -- 66
--   SELECT COUNT(*) FROM heritage_point
--     WHERE name='朱雀门（南神门）'
--       AND ROUND(lng,6)=108.433756 AND ROUND(lat,6)=34.601081;           -- 1
--   SELECT center_lng, center_lat FROM heritage_site WHERE id=1;          -- 108.433757, 34.606515
-- ============================================================

START TRANSACTION;

UPDATE heritage_point SET lng=108.433756, lat=34.601081 WHERE site_id=1 AND name='朱雀门（南神门）';  -- 原(108.434937,34.602618) 移动203m
UPDATE heritage_point SET lng=108.433757, lat=34.611950 WHERE site_id=1 AND name='玄武门（北神门）';  -- 原(108.434938,34.613491) 移动203m
UPDATE heritage_point SET lng=108.441064, lat=34.606505 WHERE site_id=1 AND name='青龙门（东门）';  -- 原(108.442249,34.608045) 移动203m
UPDATE heritage_point SET lng=108.426447, lat=34.606523 WHERE site_id=1 AND name='白虎门（西门）';  -- 原(108.427623,34.608062) 移动203m
UPDATE heritage_point SET lng=108.433188, lat=34.600487 WHERE site_id=1 AND name='朱雀门西侧石狮';  -- 原(108.434368,34.602024) 移动202m
UPDATE heritage_point SET lng=108.434325, lat=34.600485 WHERE site_id=1 AND name='朱雀门东侧石狮';  -- 原(108.435505,34.602023) 移动203m
UPDATE heritage_point SET lng=108.433189, lat=34.612546 WHERE site_id=1 AND name='玄武门西侧石狮';  -- 原(108.434369,34.614087) 移动203m
UPDATE heritage_point SET lng=108.434326, lat=34.612544 WHERE site_id=1 AND name='玄武门东侧石狮';  -- 原(108.435506,34.614086) 移动203m
UPDATE heritage_point SET lng=108.441785, lat=34.606036 WHERE site_id=1 AND name='青龙门南侧石狮';  -- 原(108.442970,34.607575) 移动203m
UPDATE heritage_point SET lng=108.441785, lat=34.606974 WHERE site_id=1 AND name='青龙门北侧石狮';  -- 原(108.442970,34.608513) 移动203m
UPDATE heritage_point SET lng=108.425726, lat=34.606055 WHERE site_id=1 AND name='白虎门南侧石狮';  -- 原(108.426902,34.607594) 移动203m
UPDATE heritage_point SET lng=108.425726, lat=34.606993 WHERE site_id=1 AND name='白虎门北侧石狮';  -- 原(108.426902,34.608532) 移动203m
UPDATE heritage_point SET lng=108.438558, lat=34.611943 WHERE site_id=1 AND name='东北角阙';  -- 原(108.439741,34.613485) 移动203m
UPDATE heritage_point SET lng=108.428956, lat=34.611955 WHERE site_id=1 AND name='西北角阙';  -- 原(108.430133,34.613496) 移动203m
UPDATE heritage_point SET lng=108.439491, lat=34.601073 WHERE site_id=1 AND name='东南角阙';  -- 原(108.440675,34.602611) 移动203m
UPDATE heritage_point SET lng=108.428020, lat=34.601087 WHERE site_id=1 AND name='西南角阙';  -- 原(108.429197,34.602624) 移动202m
UPDATE heritage_point SET lng=108.433756, lat=34.601351 WHERE site_id=1 AND name='献殿（寝殿）遗址';  -- 原(108.434937,34.602889) 移动203m
UPDATE heritage_point SET lng=108.433757, lat=34.606515 WHERE site_id=1 AND name='玄宫（地宫羡道口）';  -- 原(108.434937,34.608055) 移动203m
UPDATE heritage_point SET lng=108.432882, lat=34.594206 WHERE site_id=1 AND name='西乳台';  -- 原(108.434062,34.595741) 移动202m
UPDATE heritage_point SET lng=108.434630, lat=34.594204 WHERE site_id=1 AND name='东乳台';  -- 原(108.435810,34.595739) 移动202m
UPDATE heritage_point SET lng=108.432882, lat=34.595062 WHERE site_id=1 AND name='华表（西列）';  -- 原(108.434062,34.596597) 移动202m
UPDATE heritage_point SET lng=108.434630, lat=34.595060 WHERE site_id=1 AND name='华表（东列）';  -- 原(108.435810,34.596595) 移动202m
UPDATE heritage_point SET lng=108.432882, lat=34.595314 WHERE site_id=1 AND name='翼马（西列）';  -- 原(108.434062,34.596850) 移动202m
UPDATE heritage_point SET lng=108.434630, lat=34.595312 WHERE site_id=1 AND name='翼马（东列）';  -- 原(108.435810,34.596847) 移动202m
UPDATE heritage_point SET lng=108.432882, lat=34.595602 WHERE site_id=1 AND name='鸵鸟（西列）';  -- 原(108.434062,34.597138) 移动202m
UPDATE heritage_point SET lng=108.434630, lat=34.595600 WHERE site_id=1 AND name='鸵鸟（东列）';  -- 原(108.435810,34.597136) 移动202m
UPDATE heritage_point SET lng=108.432882, lat=34.595890 WHERE site_id=1 AND name='仗马第1对（西）';  -- 原(108.434062,34.597426) 移动202m
UPDATE heritage_point SET lng=108.434630, lat=34.595888 WHERE site_id=1 AND name='仗马第1对（东）';  -- 原(108.435810,34.597424) 移动202m
UPDATE heritage_point SET lng=108.432882, lat=34.596162 WHERE site_id=1 AND name='仗马第2对（西）';  -- 原(108.434062,34.597697) 移动202m
UPDATE heritage_point SET lng=108.434630, lat=34.596159 WHERE site_id=1 AND name='仗马第2对（东）';  -- 原(108.435810,34.597695) 移动202m
UPDATE heritage_point SET lng=108.432882, lat=34.596432 WHERE site_id=1 AND name='仗马第3对（西）';  -- 原(108.434062,34.597968) 移动202m
UPDATE heritage_point SET lng=108.434630, lat=34.596430 WHERE site_id=1 AND name='仗马第3对（东）';  -- 原(108.435810,34.597966) 移动202m
UPDATE heritage_point SET lng=108.432882, lat=34.596702 WHERE site_id=1 AND name='仗马第4对（西）';  -- 原(108.434062,34.598238) 移动202m
UPDATE heritage_point SET lng=108.434630, lat=34.596700 WHERE site_id=1 AND name='仗马第4对（东）';  -- 原(108.435810,34.598236) 移动202m
UPDATE heritage_point SET lng=108.432882, lat=34.596972 WHERE site_id=1 AND name='仗马第5对（西）';  -- 原(108.434062,34.598508) 移动202m
UPDATE heritage_point SET lng=108.434630, lat=34.596970 WHERE site_id=1 AND name='仗马第5对（东）';  -- 原(108.435810,34.598506) 移动202m
UPDATE heritage_point SET lng=108.432882, lat=34.597260 WHERE site_id=1 AND name='石人第1对（西·武将）';  -- 原(108.434062,34.598797) 移动202m
UPDATE heritage_point SET lng=108.434630, lat=34.597258 WHERE site_id=1 AND name='石人第1对（东·文臣）';  -- 原(108.435810,34.598795) 移动202m
UPDATE heritage_point SET lng=108.432882, lat=34.597531 WHERE site_id=1 AND name='石人第2对（西·武将）';  -- 原(108.434062,34.599067) 移动202m
UPDATE heritage_point SET lng=108.434630, lat=34.597529 WHERE site_id=1 AND name='石人第2对（东·文臣）';  -- 原(108.435810,34.599065) 移动202m
UPDATE heritage_point SET lng=108.432882, lat=34.597802 WHERE site_id=1 AND name='石人第3对（西·武将）';  -- 原(108.434062,34.599338) 移动202m
UPDATE heritage_point SET lng=108.434630, lat=34.597800 WHERE site_id=1 AND name='石人第3对（东·文臣）';  -- 原(108.435811,34.599336) 移动202m
UPDATE heritage_point SET lng=108.432882, lat=34.598072 WHERE site_id=1 AND name='石人第4对（西·武将）';  -- 原(108.434062,34.599609) 移动202m
UPDATE heritage_point SET lng=108.434630, lat=34.598070 WHERE site_id=1 AND name='石人第4对（东·文臣）';  -- 原(108.435811,34.599607) 移动203m
UPDATE heritage_point SET lng=108.432882, lat=34.598342 WHERE site_id=1 AND name='石人第5对（西·武将）';  -- 原(108.434062,34.599879) 移动202m
UPDATE heritage_point SET lng=108.434630, lat=34.598340 WHERE site_id=1 AND name='石人第5对（东·文臣）';  -- 原(108.435811,34.599877) 移动202m
UPDATE heritage_point SET lng=108.432882, lat=34.598613 WHERE site_id=1 AND name='石人第6对（西·武将）';  -- 原(108.434062,34.600149) 移动202m
UPDATE heritage_point SET lng=108.434630, lat=34.598610 WHERE site_id=1 AND name='石人第6对（东·文臣）';  -- 原(108.435811,34.600147) 移动202m
UPDATE heritage_point SET lng=108.432882, lat=34.598883 WHERE site_id=1 AND name='石人第7对（西·武将）';  -- 原(108.434062,34.600420) 移动202m
UPDATE heritage_point SET lng=108.434630, lat=34.598881 WHERE site_id=1 AND name='石人第7对（东·文臣）';  -- 原(108.435811,34.600418) 移动203m
UPDATE heritage_point SET lng=108.432883, lat=34.599153 WHERE site_id=1 AND name='石人第8对（西·武将）';  -- 原(108.434062,34.600690) 移动202m
UPDATE heritage_point SET lng=108.434630, lat=34.599151 WHERE site_id=1 AND name='石人第8对（东·文臣）';  -- 原(108.435811,34.600688) 移动203m
UPDATE heritage_point SET lng=108.432883, lat=34.599423 WHERE site_id=1 AND name='石人第9对（西·武将）';  -- 原(108.434062,34.600960) 移动202m
UPDATE heritage_point SET lng=108.434630, lat=34.599421 WHERE site_id=1 AND name='石人第9对（东·文臣）';  -- 原(108.435811,34.600958) 移动203m
UPDATE heritage_point SET lng=108.432883, lat=34.599694 WHERE site_id=1 AND name='石人第10对（西·武将）';  -- 原(108.434062,34.601232) 移动202m
UPDATE heritage_point SET lng=108.434630, lat=34.599692 WHERE site_id=1 AND name='石人第10对（东·文臣）';  -- 原(108.435811,34.601230) 移动203m
UPDATE heritage_point SET lng=108.433211, lat=34.612942 WHERE site_id=1 AND name='玄武门外仗马第1对（西）';  -- 原(108.434391,34.614484) 移动203m
UPDATE heritage_point SET lng=108.434304, lat=34.612941 WHERE site_id=1 AND name='玄武门外仗马第1对（东）';  -- 原(108.435484,34.614482) 移动203m
UPDATE heritage_point SET lng=108.433211, lat=34.613302 WHERE site_id=1 AND name='玄武门外仗马第2对（西）';  -- 原(108.434391,34.614844) 移动203m
UPDATE heritage_point SET lng=108.434304, lat=34.613301 WHERE site_id=1 AND name='玄武门外仗马第2对（东）';  -- 原(108.435484,34.614843) 移动203m
UPDATE heritage_point SET lng=108.433211, lat=34.613663 WHERE site_id=1 AND name='玄武门外仗马第3对（西）';  -- 原(108.434391,34.615205) 移动203m
UPDATE heritage_point SET lng=108.434304, lat=34.613661 WHERE site_id=1 AND name='玄武门外仗马第3对（东）';  -- 原(108.435484,34.615203) 移动203m
UPDATE heritage_point SET lng=108.416753, lat=34.587075 WHERE site_id=1 AND name='下宫遗址';  -- 原(108.417924,34.588608) 移动202m
UPDATE heritage_point SET lng=108.431898, lat=34.594207 WHERE site_id=1 AND name='建陵文管所（西乳台旁）';  -- 原(108.433077,34.595742) 移动202m
UPDATE heritage_point SET lng=108.418299, lat=34.588348 WHERE site_id=1 AND name='陪葬墓区（坡阳村一带）';  -- 原(108.419471,34.589881) 移动202m
UPDATE heritage_point SET lng=108.402829, lat=34.575605 WHERE site_id=1 AND name='陪葬墓（赵家围墙村北）';  -- 原(108.403994,34.577134) 移动201m

-- 遗址中心(对齐玄宫): 原(108.434937,34.608055)
UPDATE heritage_site SET center_lng=108.433757, center_lat=34.606515 WHERE id=1;

COMMIT;
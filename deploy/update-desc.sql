-- ============================================================
-- 依据史料更新遗址与点位介绍
-- 史料来源：三辅黄图、长安志、类编长安志、水经注、元和郡县图志、
--          （并参汉书、史记正义引括地志、皇览、关中记、汉旧仪等）
-- 执行: mysql -uroot -p blog < update-desc.sql
-- 注意: 仅更新 description 字段，不动坐标，可安全重复执行
-- ============================================================

START TRANSACTION;

UPDATE `heritage_site` SET `description` = '唐肃宗李亨陵寝，位于礼泉县武将山，依山为陵。据《元和郡县图志》：「肃宗建陵，在县东北十八里武将山。」陵园按唐陵制度设四门、角阙，神道两侧列置华表、翼马、鸵鸟、仗马、翁仲、石狮等石刻。陵园四门现存石狮，神道石刻保存较为完整，是唐十八陵中石刻艺术的代表之一。' WHERE `id` = 1;
UPDATE `heritage_site` SET `description` = '唐太宗李世民与文德皇后长孙氏的合葬陵，位于礼泉县九嵕山，开创唐代「依山为陵」之制。据《元和郡县图志》：「太宗昭陵，在县东北二十五里九嵕山。」昭陵陵园规模宏大，周长约 60 公里，陪葬墓达 180 余座，是目前已知规模最大、陪葬墓最多的唐代帝王陵园。' WHERE `id` = 2;
UPDATE `heritage_site` SET `description` = '唐高宗李治与女皇武则天的合葬陵，位于乾县梁山。据《元和郡县图志》：「梁山，高宗天皇大帝乾陵所在，因名曰奉天。其山即《禹贡》所云"壶口理梁及岐"，又古公亶父逾梁山至于岐下，及秦立梁山宫，皆此山也。」乾陵因山为陵，是唐十八陵中规模最大、保存最完整的一座，也是唯一未被盗掘的唐代帝陵。神道石刻序列宏大，有无字碑、述圣纪碑、六十一蕃臣像等；陵园东南分布永泰公主、章怀太子等十七座陪葬墓。' WHERE `id` = 3;
UPDATE `heritage_site` SET `description` = '秦帝国都城咸阳的核心宫殿区，位于渭河北岸窑店一带。据《三辅黄图》：「始皇穷极奢侈，筑咸阳宫，因北陵营殿，端门四达，以则紫宫，象帝居。渭水贯都，以象天汉；横桥南渡，以法牵牛。」此记载揭示咸阳宫"象天法地"的规划思想——以宫殿象紫微垣，以渭水象天河，以横桥象牵牛星。又《三辅旧事》载：「秦于渭南有兴乐宫，渭北有咸阳宫，秦昭王欲通二宫之间，造横桥长三百八十步。」已发掘一号、二号、三号、六号等宫殿基址，出土大量壁画残片、瓦当与建筑构件。' WHERE `id` = 4;
UPDATE `heritage_site` SET `description` = '秦始皇统一后规划修建的朝宫前殿，位于渭河南岸。据《三辅黄图》：「惠文王初都咸阳，取歧雍巨材，新作宫室。南临渭，北逾泾，至于离宫三百。复起阿房，末成而亡。」"末成而亡"四字已揭示阿房宫并未建成——现代考古证实前殿仅完成夯土台基，木构建筑未及兴建，历史上"项羽火烧阿房宫"之说已被考古证伪。前殿夯土台基现存东西约 1270 米、南北约 426 米，是已知规模最大的夯土建筑台基。《汉书》称「阿城，秦阿房宫也，以其墙壁崇广故俗呼为阿城」；《三辅黄图》另载其"以磁石为门"（累磁石，着铁甲者吸之不得过，故亦称却胡门）、"以木兰为梁"。' WHERE `id` = 5;
UPDATE `heritage_site` SET `description` = '唐长安城三大内之一（东内），是唐帝国最宏伟的宫殿建筑群。据《长安志》序：「窃尝望丹凤门故趾，势侔碣石，疑非人力所为，自想当时真伟观也。」《长安志》又载：「龙朔后，天子常居大明宫，乃谓（太极宫）此宫曰西内。」宫城沿南北中轴线排列含元殿、宣政殿、紫宸殿，另有麟德殿、太液池等。含元殿为外朝正殿，建于龙首原高地，以龙尾道与翔鸾、栖凤二阙闻名，为大朝代会之所。现为大明宫国家遗址公园。' WHERE `id` = 6;
UPDATE `heritage_site` SET `description` = '西汉帝国的大朝正宫，位于汉长安城西南隅。据《汉书》：「高祖七年，萧何造未央宫，立东阙、北阙、前殿、武库、太仓。上见其壮丽太甚，怒曰：『天下匈匈劳苦数岁，成败未可知，是何治宫室过度也？』何对曰：『……且天子以四海为家，非令壮丽无以重威，无令后世有以加也。』上悦。」《三辅黄图》载其规模：「未央宫周回二十八里，前殿东西五十丈，深十五丈，高三十五丈……营未央宫因龙首山以制前殿。」《西京赋》所谓"疏龙首以抗前殿"，即依龙首原高地营建，不假板筑，高出长安城。宫内殿阁众多，有宣室、麒麟、金华、承明、椒房等殿，以及石渠阁、天禄阁（汉代国家藏书与校书之所）。未央宫自汉至隋沿用八百余年，为丝绸之路世界遗产点。' WHERE `id` = 7;
UPDATE `heritage_site` SET `description` = '西汉都城，位于今西安西北。据《三辅黄图》：「高祖七年方修长安宫城，自栎阳徙居此城，本秦离宫也。初置长安城，本狭小，至惠帝更筑之。」惠帝元年始筑，「三年春，发长安六百里内男女十四万六千人，三十日罢……至五年，复发十四万五千人……九月城成，高三丈五尺，下阔一丈五尺，上阔九尺……周回六十五里。城南为南斗形，北为北斗形，至今人呼汉京城为斗城是也。」《汉旧仪》记其规模：「长安城中，经纬各长三十二里十八步，地九百七十三顷，八街九陌，三宫九府，三庙，十二门，九市，十六桥。」城设十二门（霸城、清明、宣平、覆盎、鼎路、便、章城、直城、雍、洛城、厨城、横门），城内未央宫、长乐宫、桂宫、北宫等宫室罗列，是丝绸之路的东方起点。' WHERE `id` = 8;
UPDATE `heritage_site` SET `description` = '汉高祖刘邦与吕后的陵寝，位于咸阳原上，是西汉第一座帝陵，奠定了汉代陵寝制度。据《三辅黄图》：「高祖长陵在渭水北，去长安城三十五里……长陵山，东西广一百二十丈，高十三丈。长陵城周七里，百八十步，因为殿垣，门四出，及便殿掖庭诸官寺，皆在中。」《水经注·渭水》：「又东迳长陵南，亦曰长山也。」《关中记》载帝后陵位次：「高祖陵在西，吕后陵在东，汉帝后同茔则为合葬，不合陵也。诸陵皆如此。」陵园周边陪葬萧何、曹参、周勃等功臣贵戚墓数十座，并置陵邑徙天下豪富以实之。' WHERE `id` = 9;
UPDATE `heritage_site` SET `description` = '咸阳原上的两座大型封土墓，旧题周文王陵、周武王陵，然此说早经辨伪。《长安志》引《皇览》曰：「秦武王冢在扶风安陵县西北毕陌中，大冢是也，人以为周文王冢，非也；文王冢在杜中。」《史记正义》引《括地志》亦云：「秦悼武王陵在雍州咸阳县西十里，俗名周武王陵，非也。」据《括地志》，所谓"周文王陵"实为秦惠文王之公陵，"周武王陵"实为秦悼武王之永陵。真正的周文王、武王陵当在长安杜中（今西安东南）一带。现代考古亦支持两墓形制年代更接近战国秦陵。旁侧另有传为姜太公墓者，年代与墓主同样存疑。' WHERE `id` = 10;
UPDATE `heritage_site` SET `description` = '汉文帝刘恒陵寝，位于白鹿原。据《三辅黄图》：「文帝霸陵，在长安城东七十里，因山为藏，不复起坟，就其水名，因以为陵号。」（《水经注》则作"霸陵在长安东南三十里"）"因山为藏，不复起坟"正是霸陵依山为陵、不起封土的薄葬特征。《长安志》引《关中记》云：「陵上有池，池有四出道以泻水。」2015 年后经考古确认，霸陵实为白鹿原上的"江村大墓"，纠正了元代以来"霸陵在凤凰嘴"的误载。其东为窦皇后陵，南为薄太后南陵——「文帝母薄姬南陵，在霸陵南，故曰南陵。」' WHERE `id` = 11;

UPDATE `heritage_point` SET `description` = '唐高宗李治与女皇武则天合葬玄宫，凿于梁山主峰南麓。《元和郡县图志》：「梁山，高宗天皇大帝乾陵所在，因名曰奉天。」乾陵因山为陵，是唐十八陵中规模最大且唯一未被盗掘者。' WHERE `site_id` = 3 AND `name` = '唐乾陵（玄宫）';
UPDATE `heritage_point` SET `description` = '司马道，长约三公里，两侧依次列置华表、翼马、鸵鸟、仗马、翁仲、石狮等大型石刻，为唐代陵园石刻序列的杰出代表。' WHERE `site_id` = 3 AND `name` = '乾陵神道';
UPDATE `heritage_point` SET `description` = '陵园内城北门（玄武门）遗址，门外曾列置石狮与仗马。' WHERE `site_id` = 3 AND `name` = '内城北门';
UPDATE `heritage_point` SET `description` = '神道南端东侧阙台遗址，为陵园南门外的标志性建筑，与西鹊台东西对称。' WHERE `site_id` = 3 AND `name` = '东鹊台';
UPDATE `heritage_point` SET `description` = '神道南端西侧阙台遗址，与东鹊台东西对峙。' WHERE `site_id` = 3 AND `name` = '西鹊台';
UPDATE `heritage_point` SET `description` = '神道中段阙楼建筑基址，属三出阙的皇家规格。' WHERE `site_id` = 3 AND `name` = '阙楼遗址';
UPDATE `heritage_point` SET `description` = '乾陵十七座陪葬墓之一，永泰公主李仙蕙之墓。已发掘，出土精美壁画与陶俑，现为乾陵博物馆所在地。' WHERE `site_id` = 3 AND `name` = '永泰公主墓（乾陵博物馆）';
UPDATE `heritage_point` SET `description` = '章怀太子李贤墓，乾陵主要陪葬墓。墓内《客使图》《马球图》等壁画为唐墓壁画精品。' WHERE `site_id` = 3 AND `name` = '章怀太子墓';
UPDATE `heritage_point` SET `description` = '唐代名将刘仁轨陪葬乾陵。' WHERE `site_id` = 3 AND `name` = '刘仁轨墓';
UPDATE `heritage_point` SET `description` = '唐代将领李谨行陪葬乾陵。' WHERE `site_id` = 3 AND `name` = '李谨行墓';
UPDATE `heritage_point` SET `description` = '唐中书令薛元超陪葬乾陵。' WHERE `site_id` = 3 AND `name` = '薛元超墓';
UPDATE `heritage_point` SET `description` = '咸阳宫主体宫殿基址之一。据《三辅黄图》，咸阳宫「因北陵营殿，端门四达，以则紫宫，象帝居」，体现象天法地的营建思想。基址出土大量壁画残片、瓦当、空心砖等，显示秦宫高等级装饰。' WHERE `site_id` = 4 AND `name` = '秦咸阳宫正殿六号宫殿遗址';
UPDATE `heritage_point` SET `description` = '宫室附属府库建筑基址，为研究秦代宫室营建与物资管理制度提供实物。' WHERE `site_id` = 4 AND `name` = '秦咸阳宫府库遗址';
UPDATE `heritage_point` SET `description` = '依托咸阳宫遗址建立的专题博物馆，集中展示宫殿基址与出土建筑构件、壁画。' WHERE `site_id` = 4 AND `name` = '秦咸阳宫遗址博物馆';
UPDATE `heritage_point` SET `description` = '秦都咸阳城址核心区。据《三辅黄图》：「秦孝公十二年，于渭北作咸阳，徙都之。咸阳在九嵕山、渭水北，山水俱在南，故名咸阳。」' WHERE `site_id` = 4 AND `name` = '秦咸阳城遗址';
UPDATE `heritage_point` SET `description` = '秦咸阳城遗址的西部保护范围，涵盖宫殿区以外的城郊遗存。' WHERE `site_id` = 4 AND `name` = '秦咸阳城遗址保护区';
UPDATE `heritage_point` SET `description` = '阿房宫前殿夯土台基，现存东西约 1270 米、南北约 426 米，是已知规模最大的夯土建筑台基。《三辅黄图》载「复起阿房，末成而亡」，考古证实前殿仅完成夯土基础，木构建筑并未建成。另据《三辅黄图》，阿房宫"以磁石为门"（累磁石，着铁甲者吸之不得过，故亦称却胡门）、"以木兰为梁"。' WHERE `site_id` = 5 AND `name` = '阿房宫考古遗址公园（前殿）';
UPDATE `heritage_point` SET `description` = '秦上林苑内的建筑遗存。《史记》载「始皇营朝宫阿房于上林苑」，上林苑为秦代皇家苑囿。' WHERE `site_id` = 5 AND `name` = '上林苑四号建筑遗址';
UPDATE `heritage_point` SET `description` = '阿房宫区域参照标记点，便于整体定位与导航。' WHERE `site_id` = 5 AND `name` = '阿房宫（参照点）';
UPDATE `heritage_point` SET `description` = '大明宫正殿（外朝），建于龙首原高地，以龙尾道与翔鸾、栖凤二阙闻名，为大朝代会之所。《长安志》有"唐大明宫图"专章载其形制。' WHERE `site_id` = 6 AND `name` = '含元殿遗址';
UPDATE `heritage_point` SET `description` = '大明宫内宫门之一，属宫城中轴线两侧的门址遗存。' WHERE `site_id` = 6 AND `name` = '光顺门遗址';
UPDATE `heritage_point` SET `description` = '唐大明宫的整体保护与展示区域。《长安志》序称：「窃尝望丹凤门故趾，势侔碣石，疑非人力所为。」' WHERE `site_id` = 6 AND `name` = '大明宫国家遗址公园';
UPDATE `heritage_point` SET `description` = '大明宫北半部参照点。《长安志》载「龙朔后，天子常居大明宫」，以其为东内。' WHERE `site_id` = 6 AND `name` = '大明宫（中轴参照点）';
UPDATE `heritage_point` SET `description` = '展示大明宫考古成果与唐代宫室制度的专题展馆。' WHERE `site_id` = 6 AND `name` = '大明宫遗址博物馆';
UPDATE `heritage_point` SET `description` = '未央宫正殿前殿基址。据《三辅黄图》：「前殿东西五十丈，深十五丈，高三十五丈……营未央宫因龙首山以制前殿。」《西京赋》称"疏龙首以抗前殿"，即依龙首原高地营建，不假板筑，高出长安城。' WHERE `site_id` = 7 AND `name` = '未央宫国家考古遗址公园（前殿）';
UPDATE `heritage_point` SET `description` = '未央宫后花园中的人工湖，池中筑蓬莱、方丈、瀛洲三岛，开中国皇家园林"一池三山"布局之先河。' WHERE `site_id` = 7 AND `name` = '汉太液池遗址';
UPDATE `heritage_point` SET `description` = '汉长安城南部的城址遗存，属都城外郭与建筑基址分布区。' WHERE `site_id` = 7 AND `name` = '大兴西路汉城遗址';
UPDATE `heritage_point` SET `description` = '汉长安城遗址整体保护范围。据《三辅黄图》，惠帝时征发长安六百里内男女十四万六千人筑城，「九月城成……周回六十五里。城南为南斗形，北为北斗形，至今人呼汉京城为斗城是也。」' WHERE `site_id` = 8 AND `name` = '汉长安城遗址保护区';
UPDATE `heritage_point` SET `description` = '汉长安城内未央宫北部的皇家池苑遗存。' WHERE `site_id` = 8 AND `name` = '汉太液池遗址';
UPDATE `heritage_point` SET `description` = '汉长安城东郊的西汉墓葬，现位于文景公园内。' WHERE `site_id` = 8 AND `name` = '西汉王夫人墓';
UPDATE `heritage_point` SET `description` = '汉高祖刘邦陵寝封土。据《三辅黄图》：「长陵山，东西广一百二十丈，高十三丈。长陵城周七里，百八十步，因为殿垣，门四出，及便殿掖庭诸官寺，皆在中。」《水经注·渭水》：「又东迳长陵南，亦曰长山也。」' WHERE `site_id` = 9 AND `name` = '汉高祖长陵';
UPDATE `heritage_point` SET `description` = '吕后陵寝。据《关中记》：「高祖陵在西，吕后陵在东，汉帝后同茔则为合葬，不合陵也。诸陵皆如此。」此为西汉帝后同茔异穴之制的明确记载。' WHERE `site_id` = 9 AND `name` = '汉吕后陵';
UPDATE `heritage_point` SET `description` = '展示长陵考古成果与西汉帝陵制度的专题展馆。' WHERE `site_id` = 9 AND `name` = '长陵博物馆';
UPDATE `heritage_point` SET `description` = '赵王刘如意之墓，长陵陪葬墓之一。' WHERE `site_id` = 9 AND `name` = '西汉赵王如意陵';
UPDATE `heritage_point` SET `description` = '汉高祖长女鲁元公主之墓，长陵陪葬墓之一。' WHERE `site_id` = 9 AND `name` = '鲁元公主墓';
UPDATE `heritage_point` SET `description` = '陵园南侧大型封土，旧题"周文王陵"。据《皇览》：「秦武王冢在扶风安陵县西北毕陌中，大冢是也，人以为周文王冢，非也。」《括地志》载秦惠文王陵在咸阳县西北十四里，即此；真正的文王冢在杜中。' WHERE `site_id` = 10 AND `name` = '周文王陵';
UPDATE `heritage_point` SET `description` = '陵园北侧封土，旧题"周武王陵"。据《史记正义》引《括地志》：「秦悼武王陵在雍州咸阳县西十里，俗名周武王陵，非也。」实为秦悼武王永陵。' WHERE `site_id` = 10 AND `name` = '周武王陵';
UPDATE `heritage_point` SET `description` = '周陵东侧封土墓，传为姜太公墓，年代与墓主同样存疑。' WHERE `site_id` = 10 AND `name` = '姜子牙墓';
UPDATE `heritage_point` SET `description` = '汉文帝刘恒陵寝。据《三辅黄图》：「文帝霸陵，在长安城东七十里，因山为藏，不复起坟，就其水名，因以为陵号。」2015 年后经考古确认为白鹿原"江村大墓"，为"亚"字形大墓。' WHERE `site_id` = 11 AND `name` = '汉文帝霸陵（江村大墓）';
UPDATE `heritage_point` SET `description` = '汉文帝皇后窦氏陵寝，位于霸陵东侧，地表存覆斗形封土。' WHERE `site_id` = 11 AND `name` = '窦皇后陵';
UPDATE `heritage_point` SET `description` = '薄太后陵寝。据《三辅黄图》：「文帝母薄姬南陵，在霸陵南，故曰南陵，即今所谓薄陵也。」' WHERE `site_id` = 11 AND `name` = '西汉薄太后陵（南陵）';
UPDATE `heritage_point` SET `description` = '霸陵外围的同期建筑或陪葬遗存，编号一号。' WHERE `site_id` = 11 AND `name` = '马渡王一号遗址';
UPDATE `heritage_point` SET `description` = '霸陵外围的同期建筑或陪葬遗存，编号二号。' WHERE `site_id` = 11 AND `name` = '马渡王二号遗址';

COMMIT;

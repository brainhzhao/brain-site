-- ============================================================
-- 修复 site 1(唐肃宗建陵) 点位介绍
-- 背景：建库时 description 被误写为「类别/经度/纬度」坐标串，
--       update-desc.sql 只覆盖了 site 3-11，漏了 site 1。
-- 依据：《元和郡县图志》《唐会要》《长安志》及建陵考古资料
-- 执行: mysql -uroot -p blog < fix-jianling-desc.sql
-- 注意: 仅更新 description 字段，不动坐标；可安全重复执行
-- 生成: python3 gen-jianling-desc.py
-- ============================================================

START TRANSACTION;

UPDATE `heritage_point` SET `description` = '陵园正南门，唐陵称司马门，为神道北端终点与陵园主入口。据《唐会要》，四门各置门阙一对、石狮一对，门外设阙台。朱雀门是谒陵与祭祀的主要通道，其北即献殿（寝殿）。现门址存夯土基础，门外石狮一对原址保存。' WHERE `site_id` = 1 AND `name` = '朱雀门（南神门）';
UPDATE `heritage_point` SET `description` = '陵园正北门。唐陵北门制度与南门略异：门外列置仗马，建陵玄武门外现存仗马三对共六匹，取《周礼》天子「六闲」之意，与神道仗马五对之制有别。门外原置石狮一对，因风化与人为风险已迁移保护，现仅存门址。' WHERE `site_id` = 1 AND `name` = '玄武门（北神门）';
UPDATE `heritage_point` SET `description` = '陵园东门，唐陵四门之一，门外原置石狮一对。建陵地处武将山南麓，东门临近村落，田野石刻看护难度大。2010 年该对石狮被盗，至今下落不明，现仅存门址与石座。此后当地加强了石刻的巡护与技防。' WHERE `site_id` = 1 AND `name` = '青龙门（东门）';
UPDATE `heritage_point` SET `description` = '陵园西门，唐陵四门之一，门外原置石狮一对。因长期暴露于野外、风化严重，加之人为因素影响，该对石狮已迁移保护，现仅存门址。白虎门与青龙门东西对称，是复原建陵内城范围的重要坐标点。' WHERE `site_id` = 1 AND `name` = '白虎门（西门）';
UPDATE `heritage_point` SET `description` = '朱雀门外西侧石狮，唐代陵园门狮制度之遗存，原址保存。石狮蹲踞于须弥座上，昂首挺胸、双目圆睁，鬃毛卷曲成涡，造型雄浑。其风格处于盛唐的饱满雄健向中唐的程式化过渡之间，是建陵石刻断代的重要标尺。' WHERE `site_id` = 1 AND `name` = '朱雀门西侧石狮';
UPDATE `heritage_point` SET `description` = '朱雀门外东侧石狮，与西侧成对，原址保存。两狮相向而踞，守护陵园正门。建陵四门石狮共八尊，以此对保存最为完整，狮身与座石基本完好，可观唐代陵园门狮的典型规制。' WHERE `site_id` = 1 AND `name` = '朱雀门东侧石狮';
UPDATE `heritage_point` SET `description` = '玄武门外西侧石狮，原置北门之外，与东侧成对。因北门位置偏僻、看护不便，为保护需要已迁移至文管所集中保管，原址仅存石座。其形制与南门石狮相近，体量略小。' WHERE `site_id` = 1 AND `name` = '玄武门西侧石狮';
UPDATE `heritage_point` SET `description` = '玄武门外东侧石狮，与西侧成对，现已迁移保护，原址存石座。唐陵北门列狮之制与南门同，皆取驱邪镇墓之意。该对石狮早年即已残缺，迁移前仅存狮身主体。' WHERE `site_id` = 1 AND `name` = '玄武门东侧石狮';
UPDATE `heritage_point` SET `description` = '青龙门南侧石狮，2010 年失窃，至今下落不明，现仅存基座。此案是唐代帝陵田野石刻遭盗掘的典型事件，反映出关中唐陵石刻保护的现实困境。基座尚存，保留了石狮与门址的相对位置信息。' WHERE `site_id` = 1 AND `name` = '青龙门南侧石狮';
UPDATE `heritage_point` SET `description` = '青龙门北侧石狮，与南侧成对，同于 2010 年失窃，现仅存基座。两狮原相向踞于东门之外，为陵园东侧之守卫。案发后，当地文管部门增设了监控与巡查力量。' WHERE `site_id` = 1 AND `name` = '青龙门北侧石狮';
UPDATE `heritage_point` SET `description` = '白虎门南侧石狮，因长期风化与人为风险，已迁至文管所集中保护，原址存石座。石狮原为整石雕成，蹲踞于须弥座上，狮身可见明显风化痕迹，属建陵石刻中保存较差者。' WHERE `site_id` = 1 AND `name` = '白虎门南侧石狮';
UPDATE `heritage_point` SET `description` = '白虎门北侧石狮，与南侧成对，已迁移保护，原址存石座。西门石狮迁移前已出现裂隙与表层剥落，迁移后得到妥善保管，是研究建陵石刻工艺与风化过程的实物资料。' WHERE `site_id` = 1 AND `name` = '白虎门北侧石狮';
UPDATE `heritage_point` SET `description` = '陵园内城东北角阙遗址。唐陵内城四角各设角阙，与四门阙共同构成陵园的礼制与防御界标，转角处台基高大，上建楼观。建陵角阙与门阙的连线即为内城城墙走向。遗址尚存夯土台基，可辨其平面形制。' WHERE `site_id` = 1 AND `name` = '东北角阙';
UPDATE `heritage_point` SET `description` = '陵园内城西北角阙遗址，与东北角阙对称分布于北垣两端。角阙为陵园四隅的标志性建筑，兼具礼制与瞭望功能。遗址尚存夯土台基，其与玄武门阙的连线标示出内城北界。' WHERE `site_id` = 1 AND `name` = '西北角阙';
UPDATE `heritage_point` SET `description` = '陵园内城东南角阙遗址，与西南角阙同列南垣，分列朱雀门东西两侧。角阙与门阙的间距是推算唐陵内城尺度的关键数据，据此可复原陵园的规划模数。遗址尚存夯土台基。' WHERE `site_id` = 1 AND `name` = '东南角阙';
UPDATE `heritage_point` SET `description` = '陵园内城西南角阙遗址，四角阙之一，与东南角阙东西对称。四角阙连成的矩形范围即陵园内城，建陵内城的确定对研究唐代帝陵规制及其演变具有重要意义。遗址尚存夯土台基。' WHERE `site_id` = 1 AND `name` = '西南角阙';
UPDATE `heritage_point` SET `description` = '陵园献殿（亦称寝殿）建筑基址，东西 48 米、南北 29 米，位于朱雀门以北、玄宫以南，是举行祭祀大典与陈列墓主衣冠之所。基址中存清代陕西巡抚毕沅所立碑楼，碑刻「唐肃宗建陵」五字，是清代官方考订唐陵的重要实物见证。' WHERE `site_id` = 1 AND `name` = '献殿（寝殿）遗址';
UPDATE `heritage_point` SET `description` = '陵园下宫（寝宫）建筑基址，长 110 米、宽 70 米，为守陵官员居所及供奉墓主日常饮食起居之处，亦为谒陵者斋戒之所。据《长安志》「下宫去陵五里」，建陵下宫与陵园本体的距离与文献所载唐陵制度相合，可据以复原陵园整体布局。' WHERE `site_id` = 1 AND `name` = '下宫遗址';
UPDATE `heritage_point` SET `description` = '唐肃宗玄宫（地宫）羡道口位置。肃宗李亨为玄宗第三子，安史之乱中于灵武即位，宝应元年（762 年）崩，葬建陵。依唐代「依山为陵」之制，玄宫凿于武将山主峰南麓，不另起坟。据四门连线交点推定羡道口在陵园几何中心附近；另据文献记载在正南距主峰约 500 米处。建陵玄宫未经发掘。' WHERE `site_id` = 1 AND `name` = '玄宫（地宫羡道口）';
UPDATE `heritage_point` SET `description` = '神道南端西侧门阙（乳台）。唐陵于神道南端设乳台一对，为进入陵园的第一重门阙，标志神道起始。其北依次列置华表、翼马、鸵鸟、仗马、翁仲，构成完整的神道石刻序列。乳台以夯土筑成，台基高大，上建楼观。' WHERE `site_id` = 1 AND `name` = '西乳台';
UPDATE `heritage_point` SET `description` = '神道南端东侧门阙（乳台），与西乳台东西对称，同为神道起点之标志。两乳台间距即神道宽度，是推算唐陵神道尺度与规划模数的重要依据。建陵东乳台位于文管所附近，便于参照定位。' WHERE `site_id` = 1 AND `name` = '东乳台';
UPDATE `heritage_point` SET `description` = '神道西侧华表。华表为神道石刻序列之首，唐陵定制神道两侧各一列。柱身八棱，通体雕刻蔓草纹，顶承仰莲与火珠，象征陵园的神圣界限。建陵东列华表现存且保存较好，露出地面 7.6 米；西列残损较重。' WHERE `site_id` = 1 AND `name` = '华表（西列）';
UPDATE `heritage_point` SET `description` = '神道东侧华表，现存且保存较好，露出地面 7.6 米。柱身八棱，雕刻蔓草纹，顶承仰莲与火珠。华表源自古代的诽谤木与邮表，唐陵列之于神道起始，标志由世俗空间进入陵园的神圣领域。' WHERE `site_id` = 1 AND `name` = '华表（东列）';
UPDATE `heritage_point` SET `description` = '神道西侧翼马。翼马即天马，肩生双翼，作昂首欲飞之状，象征帝王乘之升天。建陵西列翼马身长 2.40 米、身高 2.45 米，是唐十八陵翼马中体量较大者，肌肉饱满、羽翼层次分明，体现中唐石刻的写实功力。' WHERE `site_id` = 1 AND `name` = '翼马（西列）';
UPDATE `heritage_point` SET `description` = '神道东侧翼马，与西列成对。因水土流失与土崖坍塌，后半身已埋入土崖，仅前半身与双翼露出地表。翼马题材源自西域天马传说，唐陵列之于华表之北、鸵鸟之南，是神道石刻序列中体量最大的圆雕之一。' WHERE `site_id` = 1 AND `name` = '翼马（东列）';
UPDATE `heritage_point` SET `description` = '神道西侧鸵鸟浮雕。鸵鸟即唐人所称「驼鸟」，由中亚、西域诸国进贡，刻于石屏之上，象征四夷来朝、帝王德被远方，是唐陵体现天下观念的重要题材。建陵鸵鸟以减地平钑技法雕于石屏，羽毛纹样清晰可辨。' WHERE `site_id` = 1 AND `name` = '鸵鸟（西列）';
UPDATE `heritage_point` SET `description` = '神道东侧鸵鸟浮雕，与西列成对。其中 1 只早年已移藏西安碑林博物馆，得以在室内妥善保存，原址现存石屏基座。鸵鸟题材始见于乾陵，后为诸唐陵沿用，建陵所存是考察该题材演变的重要一环。' WHERE `site_id` = 1 AND `name` = '鸵鸟（东列）';
UPDATE `heritage_point` SET `description` = '神道西侧仗马第 1 对。仗马为仪仗用马，唐陵神道定制列置五对，每马侧立牵马人。建陵仗马颈下系球状铃，鞍鞯俱全，马体肥硕、四肢粗壮，雕刻写实，保留了唐代御马的形象特征。' WHERE `site_id` = 1 AND `name` = '仗马第1对（西）';
UPDATE `heritage_point` SET `description` = '神道东侧仗马第 1 对，与西列成对，同属神道仗马五对之制。马侧原立牵马石人，多已残损。仗马象征天子的仪卫车驾，与翁仲共同构成神道上象征仪仗与朝班的段落。' WHERE `site_id` = 1 AND `name` = '仗马第1对（东）';
UPDATE `heritage_point` SET `description` = '神道西侧仗马第 2 对，鞍鞯具备，颈系铃铛，马侧原有牵马石人。建陵仗马虽多残损，但序列完整，可据以复原唐代陵园神道仗马的排列规制与间距。' WHERE `site_id` = 1 AND `name` = '仗马第2对（西）';
UPDATE `heritage_point` SET `description` = '神道东侧仗马第 2 对，与西列成对。唐陵仗马以五对为常制，分列神道东西，取天子五辂之数，与北门「六闲」之制互为补充，共同构成车驾仪仗体系。' WHERE `site_id` = 1 AND `name` = '仗马第2对（东）';
UPDATE `heritage_point` SET `description` = '神道西侧仗马第 3 对，属仗马序列中段。马作站立状，姿态安静，障泥、络头、鞍桥等细节尚可辨识，是研究唐代马具形制与装饰的实物资料。' WHERE `site_id` = 1 AND `name` = '仗马第3对（西）';
UPDATE `heritage_point` SET `description` = '神道东侧仗马第 3 对，与西列成对，位于神道中部。建陵神道仗马自南而北依次排列，此对处于序列中点附近，是判断神道长度的参照点。' WHERE `site_id` = 1 AND `name` = '仗马第3对（东）';
UPDATE `heritage_point` SET `description` = '神道西侧仗马第 4 对，属仗马序列后段，其北紧接翁仲（石人）序列。仗马与翁仲的分界，标志神道由仪仗段落转入朝班段落，是石刻序列的重要节点。' WHERE `site_id` = 1 AND `name` = '仗马第4对（西）';
UPDATE `heritage_point` SET `description` = '神道东侧仗马第 4 对，与西列成对，为仗马序列倒数第二对。马体多已残缺，唯鞍鞯部分保存较好，与西侧同对仗马形制一致。' WHERE `site_id` = 1 AND `name` = '仗马第4对（东）';
UPDATE `heritage_point` SET `description` = '神道西侧仗马第 5 对，为神道仗马之末，其北即翁仲序列起点。此对仗马与石人相邻，构成神道石刻序列中仪仗与朝班的交接处。' WHERE `site_id` = 1 AND `name` = '仗马第5对（西）';
UPDATE `heritage_point` SET `description` = '神道东侧仗马第 5 对，与西列成对，同为神道仗马之末。建陵神道自乳台、华表、翼马、鸵鸟至此，仗马五对排列完整，是唐十八陵中序列保存较全者。' WHERE `site_id` = 1 AND `name` = '仗马第5对（东）';
UPDATE `heritage_point` SET `description` = '神道西侧石人（翁仲）第 1 对，武将形象，双手拄剑，着甲胄，为陵园仪卫之象征。翁仲之制源出秦代阮翁仲，汉列于宫门之外，唐陵承之列于神道。建陵翁仲共十对，西列武将、东列文臣，此对为序列之始。' WHERE `site_id` = 1 AND `name` = '石人第1对（西·武将）';
UPDATE `heritage_point` SET `description` = '神道东侧石人第 1 对，文臣形象，双手持笏，着朝服，为朝班之象征。与西侧武将相对，构成「文左武右」的仪卫格局，此对为翁仲序列之始。' WHERE `site_id` = 1 AND `name` = '石人第1对（东·文臣）';
UPDATE `heritage_point` SET `description` = '神道西侧石人第 2 对，武将拄剑像。石人高约三米，戴冠着甲，双手拄剑于身前，面容肃穆。建陵翁仲的服饰与姿态，保留了中唐时期武将的形象特征与雕刻程式。' WHERE `site_id` = 1 AND `name` = '石人第2对（西·武将）';
UPDATE `heritage_point` SET `description` = '神道东侧石人第 2 对，文臣持笏像。着宽袖朝服，双手持笏板于胸前，作上朝奏事之状，与西侧武将成对，体现唐代朝班的文武功臣之制。' WHERE `site_id` = 1 AND `name` = '石人第2对（东·文臣）';
UPDATE `heritage_point` SET `description` = '神道西侧石人第 3 对，武将拄剑像。翁仲序列自南而北排列，越近陵园核心，地位越高。此对位于序列前段，与仗马序列紧邻。' WHERE `site_id` = 1 AND `name` = '石人第3对（西·武将）';
UPDATE `heritage_point` SET `description` = '神道东侧石人第 3 对，文臣持笏像。文臣翁仲的笏板、冠冕、朝服刻画细致，是研究唐代舆服制度与官僚形象的实物资料。' WHERE `site_id` = 1 AND `name` = '石人第3对（东·文臣）';
UPDATE `heritage_point` SET `description` = '神道西侧石人第 4 对，武将拄剑像。建陵翁仲十对中，西列武将多拄剑、东列文臣多持笏，形制区分明确，是唐陵石人的基本定制。' WHERE `site_id` = 1 AND `name` = '石人第4对（西·武将）';
UPDATE `heritage_point` SET `description` = '神道东侧石人第 4 对，文臣持笏像。与西侧武将东西相向而立，夹神道而列，形成庄严肃穆的仪卫空间，强化谒陵者的礼敬之心。' WHERE `site_id` = 1 AND `name` = '石人第4对（东·文臣）';
UPDATE `heritage_point` SET `description` = '神道西侧石人第 5 对，武将拄剑像，位于翁仲序列中段。此段石人保存相对较好，甲胄纹样与剑饰尚可辨识，是研究唐代甲胄的参考。' WHERE `site_id` = 1 AND `name` = '石人第5对（西·武将）';
UPDATE `heritage_point` SET `description` = '神道东侧石人第 5 对，文臣持笏像，位于翁仲序列中段。建陵翁仲数量之多为唐陵中所少见，反映出肃宗朝对陵园制度与礼制的重视。' WHERE `site_id` = 1 AND `name` = '石人第5对（东·文臣）';
UPDATE `heritage_point` SET `description` = '神道西侧石人第 6 对，武将拄剑像。石人以整石雕成，下部嵌入土中，上部衣纹、甲片雕刻工整，体现出中唐石刻趋于程式化的倾向。' WHERE `site_id` = 1 AND `name` = '石人第6对（西·武将）';
UPDATE `heritage_point` SET `description` = '神道东侧石人第 6 对，文臣持笏像。翁仲面部多已风化模糊，然冠服轮廓仍可辨，为复原唐代文臣的服饰与仪态提供了实物依据。' WHERE `site_id` = 1 AND `name` = '石人第6对（东·文臣）';
UPDATE `heritage_point` SET `description` = '神道西侧石人第 7 对，武将拄剑像，位于翁仲序列后段。其北已接近朱雀门与献殿区域，为神道石刻序列的尾声。此段石人间距略密，是序列收束处的空间处理。' WHERE `site_id` = 1 AND `name` = '石人第7对（西·武将）';
UPDATE `heritage_point` SET `description` = '神道东侧石人第 7 对，文臣持笏像，与西侧武将成对，同处翁仲序列后段。此处地势略高，回望南面可俯瞰整条神道石刻序列，是当年谒陵路径上的观景之处。' WHERE `site_id` = 1 AND `name` = '石人第7对（东·文臣）';
UPDATE `heritage_point` SET `description` = '神道西侧石人第 8 对，武将拄剑像。建陵翁仲十对分列神道两侧，是唐陵中翁仲设置数量较多的一例，可与乾陵、泰陵等相互参证。' WHERE `site_id` = 1 AND `name` = '石人第8对（西·武将）';
UPDATE `heritage_point` SET `description` = '神道东侧石人第 8 对，文臣持笏像。石人列置的疏密与体量变化，反映出唐代陵园神道空间节奏与视觉秩序的精心设计。' WHERE `site_id` = 1 AND `name` = '石人第8对（东·文臣）';
UPDATE `heritage_point` SET `description` = '神道西侧石人第 9 对，武将拄剑像，为翁仲序列倒数第二对。此段石人多有倾斜与残损，部分头部已佚失，显露风化之严重。' WHERE `site_id` = 1 AND `name` = '石人第9对（西·武将）';
UPDATE `heritage_point` SET `description` = '神道东侧石人第 9 对，文臣持笏像，为翁仲序列倒数第二对。因地处田畴，长期受农耕与水土流失影响，保存状况一般。' WHERE `site_id` = 1 AND `name` = '石人第9对（东·文臣）';
UPDATE `heritage_point` SET `description` = '神道西侧石人第 10 对，为翁仲序列之末，武将拄剑像。其北即神道终点，接朱雀门与献殿。此对石人的位置标示出神道石刻序列的北界。' WHERE `site_id` = 1 AND `name` = '石人第10对（西·武将）';
UPDATE `heritage_point` SET `description` = '神道东侧石人第 10 对，为翁仲序列之末，文臣持笏像。至此，建陵神道自乳台、华表、翼马、鸵鸟、仗马至翁仲的完整序列结束，是唐十八陵中石刻序列保存较完整的一例。' WHERE `site_id` = 1 AND `name` = '石人第10对（东·文臣）';
UPDATE `heritage_point` SET `description` = '玄武门外西侧仗马第 1 对。唐陵定制北门外列置仗马六匹（三对），取《周礼》「六闲」之意，与神道仗马五对之制有别，象征天子六马之驾与厩牧制度。' WHERE `site_id` = 1 AND `name` = '玄武门外仗马第1对（西）';
UPDATE `heritage_point` SET `description` = '玄武门外东侧仗马第 1 对，与西列成对，同取「六闲」之制。北门仗马列于玄武门之外，是唐陵北门区域最具标志性的石刻群。' WHERE `site_id` = 1 AND `name` = '玄武门外仗马第1对（东）';
UPDATE `heritage_point` SET `description` = '玄武门外西侧仗马第 2 对，属北门仗马六匹之数。北门石刻数量虽少于神道，但制度自成体系，体现出唐陵对四方门域的差异化安排。' WHERE `site_id` = 1 AND `name` = '玄武门外仗马第2对（西）';
UPDATE `heritage_point` SET `description` = '玄武门外东侧仗马第 2 对，与西列成对。建陵北门仗马与神道仗马在体量、装饰与牵马人配置上略有差异，可资比较研究。' WHERE `site_id` = 1 AND `name` = '玄武门外仗马第2对（东）';
UPDATE `heritage_point` SET `description` = '玄武门外西侧仗马第 3 对，为北门仗马之末。六匹仗马分三对列于北门外，合「六闲」之数，是唐陵北门石刻制度的重要特征。' WHERE `site_id` = 1 AND `name` = '玄武门外仗马第3对（西）';
UPDATE `heritage_point` SET `description` = '玄武门外东侧仗马第 3 对，为北门仗马之末。与西侧三对合计六匹，完整对应《周礼》「天子六闲」的礼制规定，是建陵北门石刻的完整遗存。' WHERE `site_id` = 1 AND `name` = '玄武门外仗马第3对（东）';
UPDATE `heritage_point` SET `description` = '建陵文物管理所，位于西乳台旁，负责陵园的日常看护与管理。自驾导航「建陵文管所」可达，以此为基准步行参观神道石刻与陵园四门最为便利，是实地踏查建陵的理想起点与坐标参照。' WHERE `site_id` = 1 AND `name` = '建陵文管所（西乳台旁）';
UPDATE `heritage_point` SET `description` = '建陵陪葬墓区，位于坡阳村一带。据文献记载，平定安史之乱的名将郭子仪陪葬建陵，墓前存明代所立碑。区内原有封土数座，多已夷平，仅存数座可辨，是考察唐代功臣陪葬制度的重要区域。' WHERE `site_id` = 1 AND `name` = '陪葬墓区（坡阳村一带）';
UPDATE `heritage_point` SET `description` = '赵家围墙村北陪葬墓，另有封土数座，墓主不详，属建陵陪葬墓区外围遗存。建陵陪葬墓数量远少于昭陵（一百八十余座），反映出安史之乱后唐王朝国力衰退、陵制趋于简略的历史背景。' WHERE `site_id` = 1 AND `name` = '陪葬墓（赵家围墙村北）';

COMMIT;

-- 验证(期望 66 条全部命中，无坐标串残留):
--   SELECT COUNT(*) FROM heritage_point WHERE site_id=1 AND description LIKE '类别：%';  -- 0
--   SELECT COUNT(*) FROM heritage_point WHERE site_id=1 AND LENGTH(description)>40;      -- 66

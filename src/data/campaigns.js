// 戰區決策依國家、對手、據點與前案依序判定。天數以推演日計。
export const africa='moroc naf tunis libya beng tobruk alamein alex suez malta gib'.split(' ');
export const splits={moroc:'naf',tunis:'naf',beng:'libya',tobruk:'libya',alamein:'suez',alex:'suez',malta:'brit',gib:'brit'};
export const orders=[
 // 代碼、主導、對手、必要據點、前案、名稱、適用區、投入方案、保守方案
 ['pearl','jp','us','jp','','珍珠港行動','pac ph','突襲太平洋艦隊','暫緩對美開戰'],
 ['italy','de','uk','nf','','義大利參戰協商','libya','援助義軍開闢地中海戰線','維持義大利中立'],
 ['compass','uk','it','suez','','羅盤行動','alamein tobruk beng','西進昔蘭尼加','保衛運河'],
 ['korps','de','uk','core','','北非軍團馳援','libya beng tobruk alamein','派遣機動部隊','優先歐陸'],
 ['siege','uk','it','malta','','馬爾他護航戰','malta','調集護航艦隊','保存艦隊'],
 ['crusader','uk','it','suez','compass','十字軍行動','tobruk beng','打通托布魯克','整補第八軍團'],
 ['desert','uk','it','alex','crusader','阿拉曼會戰','alamein tobruk beng','集中裝甲反擊','固守亞歷山卓'],
 ['sicily','uk','it','tunis','desert','西西里登陸','nap it','登陸南義','整固北非'],
 ['dynamo','uk','de','brit','','敦克爾克撤退','nf norm','撤回遠征軍','保留橋頭堡'],
 ['eagle','de','uk','nf','','鷹日行動','brit','集中航空兵','保存戰機'],
 ['barge','de','uk','nf','eagle','海峽船團戰','brit scot','截擊補給船團','保全港口'],
 ['evac','su','de','ural','','烏拉爾工業疏散','ural mo','東遷機具','就地生產'],
 ['uranus','su','de','mo','evac','天王星行動','ua crime cau','南翼反攻','加固首都'],
 ['bagration','su','de','by','uranus','巴格拉季昂行動','lw vil pl ep','西進維斯瓦河','重建鐵路'],
 ['burma','cn','jp','yn','','滇緬公路運輸','yn bur scch','組織遠征軍','保存運輸車隊'],
 ['ichi','jp','cn','nc','','一號作戰','cc hn gx','貫通大陸交通線','保衛華北'],
 ['hunan','cn','jp','scch','burma','湘西會戰','hn gx cc','機動側擊','構築縱深'],
 ['midway','us','jp','pac','','中途島海戰','pac ph','集中航空母艦','固守夏威夷'],
 ['leyte','us','jp','pac','midway','雷伊泰灣海戰','ph tw is','重返菲律賓','維持遠洋封鎖'],
 ['cobra','us','de','norm','','眼鏡蛇行動','nf als rh','突破諾曼第','整頓灘頭'],
 ['france','fr','de','sf','','魏剛防線','nf norm als','調動機動預備隊','疏散南方工廠']
];
export const staff={
 de:['古德林','裝甲先鋒','plains',.15,'平原'],uk:['蒙哥馬利','精密籌劃','desert',.18,'北非'],
 fr:['甘末林','要塞協同','urban',.15,'都市'],us:['艾森豪','聯合登陸','sea',.16,'登陸'],
 su:['朱可夫','縱深突擊','plains',.14,'平原'],jp:['山下奉文','叢林穿插','mountain',.17,'山地叢林'],
 cn:['白崇禧','山地機動','mountain',.17,'山地叢林']
};
export const reserveStaff={
 de:['隆美爾','沙漠之狐','desert',.25,'北非'],uk:['亞歷山大','兩棲協同','sea',.17,'登陸'],
 fr:['戴高樂','裝甲反擊','plains',.16,'平原'],us:['巴頓','快速突破','plains',.18,'平原'],
 su:['羅科索夫斯基','林地穿插','forest',.2,'丘陵森林'],jp:['今村均','島嶼攻勢','sea',.17,'登陸'],
 cn:['薛岳','天爐戰法','forest',.2,'丘陵森林']
};
export const medals=[
 ['industry','世界工廠','掌握全球一半工廠'],['sea','七海霸主','戰時五個海區同時達 60%'],
 ['sky','天空之王','戰時三大空域同時達 60%'],['peace','和平締造者','連續十年未參戰'],
 ['oil','黑色黃金','控制半數以上基礎油產'],['order','世界新秩序','陣營控制全球 75% 勝利點'],
 ['treaty','會議桌上的勝利','完成一次戰後和平會議'],['canal','地中海之鑰','同時掌握直布羅陀、馬爾他、蘇伊士'],
 ['de','海獅上岸','德國控制英倫'],['uk','沙漠之鼠','英國控制從突尼西亞到蘇伊士的海岸'],
 ['fr','光復巴黎','法國收復曾失守的巴黎'],['su','從莫斯科到柏林','蘇聯同時控制兩座首都'],
 ['jp','北進論的勝利','日本控制遠東、雅庫特和貝加爾'],['cn','山河光復','中華民國控制東北、臺灣與原有核心'],
 ['us','民主兵工廠','美國同時租借援助五國']
];

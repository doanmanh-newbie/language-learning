/* ===== HànFlash – dữ liệu học liệu ===== */
/* Từ vựng: chữ Hán | pinyin (cách nhau theo âm tiết) | âm Hán Việt | nghĩa | HSK | chủ đề */
const TOPICS = {
  chao:    { name: 'Chào hỏi & giao tiếp', icon: '礼' },
  giadinh: { name: 'Gia đình', icon: '家' },
  so:      { name: 'Số & thời gian', icon: '时' },
  an:      { name: 'Ăn uống', icon: '食' },
  mua:     { name: 'Mua sắm', icon: '买' },
  hoc:     { name: 'Trường học & tri thức', icon: '学' },
  viec:    { name: 'Công việc & xã hội', icon: '工' },
  di:      { name: 'Giao thông & địa điểm', icon: '路' },
  suckhoe: { name: 'Cơ thể & sức khỏe', icon: '身' },
  troi:    { name: 'Thời tiết & thiên nhiên', icon: '天' },
  sothich: { name: 'Sở thích & giải trí', icon: '乐' },
  nha:     { name: 'Nhà cửa & đồ vật', icon: '房' },
  camxuc:  { name: 'Cảm xúc & tính cách', icon: '心' },
};

const VOCAB_RAW = `
你好|nǐ hǎo|nhĩ hảo|xin chào|1|chao
谢谢|xiè xie|tạ tạ|cảm ơn|1|chao
再见|zài jiàn|tái kiến|tạm biệt|1|chao
对不起|duì bu qǐ|đối bất khởi|xin lỗi|1|chao
没关系|méi guān xi|một quan hệ|không sao|1|chao
请|qǐng|thỉnh|mời; xin|1|chao
名字|míng zi|danh tự|tên|1|chao
朋友|péng you|bằng hữu|bạn bè|1|chao
认识|rèn shi|nhận thức|quen biết|1|chao
介绍|jiè shào|giới thiệu|giới thiệu|2|chao
问题|wèn tí|vấn đề|câu hỏi, vấn đề|2|chao
回答|huí dá|hồi đáp|trả lời|2|chao
希望|xī wàng|hi vọng|hy vọng|2|chao
欢迎|huān yíng|hoan nghênh|chào mừng|3|chao
同意|tóng yì|đồng ý|đồng ý|3|chao
礼貌|lǐ mào|lễ mạo|lễ phép|4|chao
爸爸|bà ba|bá bá|bố|1|giadinh
妈妈|mā ma|ma ma|mẹ|1|giadinh
儿子|ér zi|nhi tử|con trai|1|giadinh
女儿|nǚ ér|nữ nhi|con gái|1|giadinh
家|jiā|gia|nhà, gia đình|1|giadinh
哥哥|gē ge|ca ca|anh trai|2|giadinh
姐姐|jiě jie|thư thư|chị gái|2|giadinh
弟弟|dì di|đệ đệ|em trai|2|giadinh
妹妹|mèi mei|muội muội|em gái|2|giadinh
丈夫|zhàng fu|trượng phu|chồng|2|giadinh
妻子|qī zi|thê tử|vợ|2|giadinh
孩子|hái zi|hài tử|đứa trẻ, con cái|2|giadinh
爷爷|yé ye|gia gia|ông nội|3|giadinh
奶奶|nǎi nai|nãi nãi|bà nội|3|giadinh
结婚|jié hūn|kết hôn|kết hôn|3|giadinh
父母|fù mǔ|phụ mẫu|bố mẹ|4|giadinh
亲戚|qīn qi|thân thích|họ hàng|4|giadinh
一|yī|nhất|một|1|so
二|èr|nhị|hai|1|so
三|sān|tam|ba|1|so
十|shí|thập|mười|1|so
今天|jīn tiān|kim thiên|hôm nay|1|so
明天|míng tiān|minh thiên|ngày mai|1|so
昨天|zuó tiān|tạc thiên|hôm qua|1|so
年|nián|niên|năm|1|so
月|yuè|nguyệt|tháng; mặt trăng|1|so
星期|xīng qī|tinh kỳ|tuần; thứ|1|so
时候|shí hou|thời hậu|lúc, khi|1|so
现在|xiàn zài|hiện tại|bây giờ|1|so
上午|shàng wǔ|thượng ngọ|buổi sáng|1|so
百|bǎi|bách|trăm|2|so
千|qiān|thiên|nghìn|2|so
小时|xiǎo shí|tiểu thời|giờ, tiếng đồng hồ|2|so
时间|shí jiān|thời gian|thời gian|2|so
已经|yǐ jīng|dĩ kinh|đã|2|so
以前|yǐ qián|dĩ tiền|trước đây|3|so
将来|jiāng lái|tương lai|tương lai|4|so
吃|chī|ngật|ăn|1|an
喝|hē|hát|uống|1|an
水|shuǐ|thủy|nước|1|an
米饭|mǐ fàn|mễ phạn|cơm|1|an
茶|chá|trà|trà|1|an
菜|cài|thái|món ăn; rau|1|an
水果|shuǐ guǒ|thủy quả|hoa quả|1|an
苹果|píng guǒ|bình quả|quả táo|1|an
饭店|fàn diàn|phạn điếm|nhà hàng|1|an
面条|miàn tiáo|miến điều|mì sợi|2|an
鸡蛋|jī dàn|kê đản|trứng gà|2|an
牛奶|niú nǎi|ngưu nãi|sữa bò|2|an
咖啡|kā fēi|ca phê|cà phê|2|an
饿|è|ngạ|đói|3|an
甜|tián|điềm|ngọt|3|an
菜单|cài dān|thái đơn|thực đơn|3|an
味道|wèi dao|vị đạo|mùi vị|4|an
营养|yíng yǎng|dinh dưỡng|dinh dưỡng|5|an
买|mǎi|mãi|mua|1|mua
钱|qián|tiền|tiền|1|mua
块|kuài|khối|đồng (tiền); miếng|1|mua
多少|duō shao|đa thiểu|bao nhiêu|1|mua
商店|shāng diàn|thương điếm|cửa hàng|1|mua
衣服|yī fu|y phục|quần áo|1|mua
卖|mài|mại|bán|2|mua
贵|guì|quý|đắt|2|mua
便宜|pián yi|tiện nghi|rẻ|2|mua
颜色|yán sè|nhan sắc|màu sắc|2|mua
超市|chāo shì|siêu thị|siêu thị|3|mua
信用卡|xìn yòng kǎ|tín dụng tạp|thẻ tín dụng|3|mua
价格|jià gé|giá cách|giá cả|4|mua
打折|dǎ zhé|đả chiết|giảm giá|4|mua
学习|xué xí|học tập|học tập|1|hoc
学生|xué sheng|học sinh|học sinh|1|hoc
老师|lǎo shī|lão sư|giáo viên|1|hoc
学校|xué xiào|học hiệu|trường học|1|hoc
汉语|hàn yǔ|Hán ngữ|tiếng Hán|1|hoc
书|shū|thư|sách|1|hoc
字|zì|tự|chữ|1|hoc
读|dú|độc|đọc|1|hoc
写|xiě|tả|viết|1|hoc
大学|dà xué|đại học|đại học|2|hoc
考试|kǎo shì|khảo thí|thi cử|2|hoc
教室|jiào shì|giáo thất|phòng học|2|hoc
课|kè|khóa|bài học, tiết học|2|hoc
作业|zuò yè|tác nghiệp|bài tập về nhà|3|hoc
历史|lì shǐ|lịch sử|lịch sử|3|hoc
文化|wén huà|văn hóa|văn hóa|3|hoc
图书馆|tú shū guǎn|đồ thư quán|thư viện|3|hoc
知识|zhī shi|tri thức|kiến thức|4|hoc
规律|guī lǜ|quy luật|quy luật|5|hoc
传统|chuán tǒng|truyền thống|truyền thống|5|hoc
风俗|fēng sú|phong tục|phong tục|5|hoc
渊博|yuān bó|uyên bác|uyên bác|6|hoc
精益求精|jīng yì qiú jīng|tinh ích cầu tinh|đã tốt còn muốn tốt hơn|6|hoc
工作|gōng zuò|công tác|công việc, làm việc|1|viec
医生|yī shēng|y sinh|bác sĩ|1|viec
公司|gōng sī|công ty|công ty|2|viec
经理|jīng lǐ|kinh lý|giám đốc, quản lý|3|viec
会议|huì yì|hội nghị|cuộc họp|3|viec
同事|tóng shì|đồng sự|đồng nghiệp|3|viec
环境|huán jìng|hoàn cảnh|môi trường|3|viec
经济|jīng jì|kinh tế|kinh tế|4|viec
经验|jīng yàn|kinh nghiệm|kinh nghiệm|4|viec
成功|chéng gōng|thành công|thành công|4|viec
工资|gōng zī|công tư|tiền lương|4|viec
律师|lǜ shī|luật sư|luật sư|4|viec
职业|zhí yè|chức nghiệp|nghề nghiệp|4|viec
发展|fā zhǎn|phát triển|phát triển|4|viec
效率|xiào lǜ|hiệu suất|hiệu suất|5|viec
竞争|jìng zhēng|cạnh tranh|cạnh tranh|5|viec
合同|hé tong|hợp đồng|hợp đồng|5|viec
繁荣|fán róng|phồn vinh|phồn vinh|6|viec
斟酌|zhēn zhuó|châm chước|cân nhắc kỹ|6|viec
颁布|bān bù|ban bố|ban hành|6|viec
统筹|tǒng chóu|thống trù|quy hoạch tổng thể|6|viec
中国|zhōng guó|Trung Quốc|Trung Quốc|1|di
北京|běi jīng|Bắc Kinh|Bắc Kinh|1|di
医院|yī yuàn|y viện|bệnh viện|1|di
飞机|fēi jī|phi cơ|máy bay|1|di
出租车|chū zū chē|xuất tô xa|taxi|1|di
火车站|huǒ chē zhàn|hỏa xa trạm|ga tàu hỏa|2|di
机场|jī chǎng|cơ trường|sân bay|2|di
路|lù|lộ|đường|2|di
旅游|lǚ yóu|lữ du|du lịch|2|di
地铁|dì tiě|địa thiết|tàu điện ngầm|3|di
国家|guó jiā|quốc gia|đất nước|3|di
城市|chéng shì|thành thị|thành phố|3|di
地图|dì tú|địa đồ|bản đồ|3|di
护照|hù zhào|hộ chiếu|hộ chiếu|3|di
交通|jiāo tōng|giao thông|giao thông|4|di
身体|shēn tǐ|thân thể|cơ thể, sức khỏe|2|suckhoe
眼睛|yǎn jing|nhãn tinh|mắt|2|suckhoe
手|shǒu|thủ|tay|2|suckhoe
生病|shēng bìng|sinh bệnh|bị ốm|2|suckhoe
药|yào|dược|thuốc|2|suckhoe
运动|yùn dòng|vận động|vận động, thể thao|2|suckhoe
休息|xiū xi|hưu tức|nghỉ ngơi|2|suckhoe
头|tóu|đầu|đầu|3|suckhoe
健康|jiàn kāng|kiện khang|khỏe mạnh|3|suckhoe
心|xīn|tâm|tim; lòng|3|suckhoe
感冒|gǎn mào|cảm mạo|cảm cúm|3|suckhoe
疼|téng|đông|đau|3|suckhoe
危险|wēi xiǎn|nguy hiểm|nguy hiểm|4|suckhoe
保持|bǎo chí|bảo trì|giữ gìn, duy trì|5|suckhoe
天气|tiān qì|thiên khí|thời tiết|1|troi
热|rè|nhiệt|nóng|1|troi
冷|lěng|lãnh|lạnh|1|troi
下雨|xià yǔ|hạ vũ|mưa|1|troi
雪|xuě|tuyết|tuyết|2|troi
晴|qíng|tình|nắng ráo|2|troi
阴|yīn|âm|âm u|2|troi
风|fēng|phong|gió|3|troi
春|chūn|xuân|mùa xuân|3|troi
夏|xià|hạ|mùa hạ|3|troi
秋|qiū|thu|mùa thu|3|troi
冬|dōng|đông|mùa đông|3|troi
太阳|tài yáng|thái dương|mặt trời|3|troi
山|shān|sơn|núi|3|troi
河|hé|hà|sông|3|troi
动物|dòng wù|động vật|động vật|3|troi
自然|zì rán|tự nhiên|tự nhiên|4|troi
资源|zī yuán|tư nguyên|tài nguyên|5|troi
宇宙|yǔ zhòu|vũ trụ|vũ trụ|5|troi
灾害|zāi hài|tai hại|thiên tai, tai họa|5|troi
弥漫|mí màn|di mạn|lan tỏa khắp nơi|6|troi
看|kàn|khán|xem, nhìn|1|sothich
电影|diàn yǐng|điện ảnh|phim|1|sothich
喜欢|xǐ huan|hỉ hoan|thích|1|sothich
唱歌|chàng gē|xướng ca|hát|2|sothich
跳舞|tiào wǔ|khiêu vũ|nhảy múa|2|sothich
游泳|yóu yǒng|du vịnh|bơi|2|sothich
踢足球|tī zú qiú|thích túc cầu|đá bóng|2|sothich
音乐|yīn yuè|âm nhạc|âm nhạc|3|sothich
画|huà|họa|vẽ; bức tranh|3|sothich
爱好|ài hào|ái hảo|sở thích|3|sothich
旅行|lǚ xíng|lữ hành|du lịch, đi xa|4|sothich
小说|xiǎo shuō|tiểu thuyết|tiểu thuyết|4|sothich
艺术|yì shù|nghệ thuật|nghệ thuật|4|sothich
桌子|zhuō zi|trác tử|cái bàn|1|nha
椅子|yǐ zi|ỷ tử|cái ghế|1|nha
电脑|diàn nǎo|điện não|máy tính|1|nha
电视|diàn shì|điện thị|ti vi|1|nha
杯子|bēi zi|bôi tử|cái cốc|1|nha
房间|fáng jiān|phòng gian|căn phòng|2|nha
门|mén|môn|cửa|2|nha
手机|shǒu jī|thủ cơ|điện thoại di động|2|nha
冰箱|bīng xiāng|băng tương|tủ lạnh|3|nha
空调|kōng tiáo|không điều|điều hòa|3|nha
钥匙|yào shi|thược thi|chìa khóa|4|nha
家具|jiā jù|gia cụ|đồ nội thất|4|nha
厨房|chú fáng|trù phòng|nhà bếp|4|nha
高兴|gāo xìng|cao hứng|vui vẻ|1|camxuc
爱|ài|ái|yêu|1|camxuc
快乐|kuài lè|khoái lạc|vui vẻ, hạnh phúc|2|camxuc
累|lèi|lụy|mệt|2|camxuc
生气|shēng qì|sinh khí|tức giận|3|camxuc
担心|dān xīn|đảm tâm|lo lắng|3|camxuc
害怕|hài pà|hại phạ|sợ hãi|3|camxuc
满意|mǎn yì|mãn ý|hài lòng|3|camxuc
热情|rè qíng|nhiệt tình|nhiệt tình|3|camxuc
认真|rèn zhēn|nhận chân|nghiêm túc, chăm chỉ|3|camxuc
聪明|cōng ming|thông minh|thông minh|3|camxuc
幸福|xìng fú|hạnh phúc|hạnh phúc|4|camxuc
骄傲|jiāo ào|kiêu ngạo|kiêu ngạo; tự hào|4|camxuc
勇敢|yǒng gǎn|dũng cảm|dũng cảm|4|camxuc
感动|gǎn dòng|cảm động|cảm động|4|camxuc
自信|zì xìn|tự tín|tự tin|4|camxuc
耐心|nài xīn|nại tâm|kiên nhẫn|4|camxuc
珍惜|zhēn xī|trân tích|trân trọng|5|camxuc
寂寞|jì mò|tịch mịch|cô đơn|5|camxuc
犹豫|yóu yù|do dự|do dự|5|camxuc
矛盾|máo dùn|mâu thuẫn|mâu thuẫn|5|camxuc
崇拜|chóng bài|sùng bái|sùng bái|6|camxuc
憧憬|chōng jǐng|sung cảnh|mong ước, khao khát|6|camxuc
慷慨|kāng kǎi|khảng khái|hào phóng|6|camxuc
荒谬|huāng miù|hoang mậu|hoang đường|6|camxuc
机会|jī huì|cơ hội|cơ hội|3|viec
办法|bàn fǎ|biện pháp|cách, biện pháp|3|viec
解决|jiě jué|giải quyết|giải quyết|3|viec
决定|jué dìng|quyết định|quyết định|3|viec
重要|zhòng yào|trọng yếu|quan trọng|3|viec
检查|jiǎn chá|kiểm tra|kiểm tra|3|suckhoe
鼻子|bí zi|tỵ tử|mũi|3|suckhoe
耳朵|ěr duo|nhĩ đóa|tai|3|suckhoe
比赛|bǐ sài|tỷ tái|trận thi đấu|3|sothich
游戏|yóu xì|du hí|trò chơi|3|sothich
节日|jié rì|tiết nhật|ngày lễ|3|hoc
简单|jiǎn dān|giản đơn|đơn giản|3|hoc
提高|tí gāo|đề cao|nâng cao|3|hoc
水平|shuǐ píng|thủy bình|trình độ|3|hoc
季节|jì jié|quý tiết|mùa|3|troi
附近|fù jìn|phụ cận|gần đây, lân cận|3|di
银行|yín háng|ngân hàng|ngân hàng|3|di
世界|shì jiè|thế giới|thế giới|3|di
邻居|lín jū|lân cư|hàng xóm|3|nha
叔叔|shū shu|thúc thúc|chú|3|giadinh
阿姨|ā yí|a di|cô, dì|3|giadinh
年轻|nián qīng|niên khinh|trẻ tuổi|3|camxuc
相信|xiāng xìn|tương tín|tin tưởng|3|camxuc
注意|zhù yì|chú ý|chú ý|3|chao
经常|jīng cháng|kinh thường|thường xuyên|3|so
突然|tū rán|đột nhiên|đột nhiên|3|so
面包|miàn bāo|miến bao|bánh mì|3|an
香蕉|xiāng jiāo|hương tiêu|quả chuối|3|an
啤酒|pí jiǔ|bì tửu|bia|3|an
裤子|kù zi|khố tử|cái quần|3|mua
帽子|mào zi|mạo tử|cái mũ|3|mua
皮鞋|pí xié|bì hài|giày da|3|mua
道歉|dào qiàn|đạo khiểm|xin lỗi|4|chao
保护|bǎo hù|bảo hộ|bảo vệ|4|troi
污染|wū rǎn|ô nhiễm|ô nhiễm|4|troi
森林|sēn lín|sâm lâm|rừng|4|troi
海洋|hǎi yáng|hải dương|đại dương|4|troi
温度|wēn dù|ôn độ|nhiệt độ|4|troi
社会|shè huì|xã hội|xã hội|4|viec
责任|zé rèn|trách nhiệm|trách nhiệm|4|viec
能力|néng lì|năng lực|năng lực|4|viec
计划|jì huà|kế hoạch|kế hoạch|4|viec
招聘|zhāo pìn|chiêu sính|tuyển dụng|4|viec
面试|miàn shì|diện thí|phỏng vấn|4|viec
优秀|yōu xiù|ưu tú|xuất sắc|4|hoc
专业|zhuān yè|chuyên nghiệp|chuyên ngành|4|hoc
语法|yǔ fǎ|ngữ pháp|ngữ pháp|4|hoc
博士|bó shì|bác sĩ|tiến sĩ|4|hoc
硕士|shuò shì|thạc sĩ|thạc sĩ|4|hoc
证书|zhèng shū|chứng thư|chứng chỉ|4|hoc
留学|liú xué|lưu học|du học|4|hoc
烤鸭|kǎo yā|khảo áp|vịt quay|4|an
饺子|jiǎo zi|giảo tử|sủi cảo|4|an
葡萄|pú tao|bồ đào|quả nho|4|an
盐|yán|diêm|muối|4|an
购物|gòu wù|cấu vật|mua sắm|4|mua
质量|zhì liàng|chất lượng|chất lượng|4|mua
免费|miǎn fèi|miễn phí|miễn phí|4|mua
收入|shōu rù|thu nhập|thu nhập|4|mua
高速公路|gāo sù gōng lù|cao tốc công lộ|đường cao tốc|4|di
加油站|jiā yóu zhàn|gia du trạm|trạm xăng|4|di
导游|dǎo yóu|đạo du|hướng dẫn viên du lịch|4|di
签证|qiān zhèng|thiêm chứng|thị thực, visa|4|di
减肥|jiǎn féi|giảm phì|giảm cân|4|suckhoe
咳嗽|ké sou|khái thấu|ho|4|suckhoe
皮肤|pí fū|bì phu|làn da|4|suckhoe
心情|xīn qíng|tâm tình|tâm trạng|4|camxuc
友好|yǒu hǎo|hữu hảo|thân thiện|4|camxuc
诚实|chéng shí|thành thực|thật thà|4|camxuc
羡慕|xiàn mù|tiện mộ|ngưỡng mộ, ghen tị|4|camxuc
京剧|jīng jù|kinh kịch|kinh kịch|4|sothich
网球|wǎng qiú|võng cầu|quần vợt|4|sothich
沙发|shā fā|sa phát|ghế sofa|4|nha
窗户|chuāng hu|song hộ|cửa sổ|4|nha
镜子|jìng zi|kính tử|cái gương|4|nha
称呼|chēng hu|xưng hô|cách xưng hô|5|chao
贡献|gòng xiàn|cống hiến|cống hiến|5|viec
谈判|tán pàn|đàm phán|đàm phán|5|viec
投资|tóu zī|đầu tư|đầu tư|5|viec
利润|lì rùn|lợi nhuận|lợi nhuận|5|viec
退休|tuì xiū|thoái hưu|nghỉ hưu|5|viec
政治|zhèng zhì|chính trị|chính trị|5|viec
概念|gài niàn|khái niệm|khái niệm|5|hoc
哲学|zhé xué|triết học|triết học|5|hoc
文学|wén xué|văn học|văn học|5|hoc
逻辑|luó ji|la tập|logic|5|hoc
气候|qì hòu|khí hậu|khí hậu|5|troi
地震|dì zhèn|địa chấn|động đất|5|troi
沙漠|shā mò|sa mạc|sa mạc|5|troi
蔬菜|shū cài|sơ thái|rau xanh|5|an
酱油|jiàng yóu|tương du|xì dầu|5|an
消费|xiāo fèi|tiêu phí|tiêu dùng|5|mua
批发|pī fā|phê phát|bán buôn|5|mua
傍晚|bàng wǎn|bàng vãn|chạng vạng|5|so
期间|qī jiān|kỳ gian|trong thời gian|5|so
日程|rì chéng|nhật trình|lịch trình|5|so
疲劳|pí láo|bì lao|mệt mỏi|5|suckhoe
肌肉|jī ròu|cơ nhục|cơ bắp|5|suckhoe
魅力|mèi lì|mị lực|sức hút|5|camxuc
谦虚|qiān xū|khiêm hư|khiêm tốn|5|camxuc
冷淡|lěng dàn|lãnh đạm|lạnh nhạt|5|camxuc
摄影|shè yǐng|nhiếp ảnh|nhiếp ảnh|5|sothich
围棋|wéi qí|vi kỳ|cờ vây|5|sothich
武术|wǔ shù|võ thuật|võ thuật|5|sothich
郊区|jiāo qū|giao khu|ngoại ô|5|di
港口|gǎng kǒu|cảng khẩu|bến cảng|5|di
宿舍|sù shè|túc xá|ký túc xá|5|nha
抽屉|chōu ti|trừu thế|ngăn kéo|5|nha
嫂子|sǎo zi|tẩu tử|chị dâu|5|giadinh
媳妇|xí fù|tức phụ|con dâu; vợ|5|giadinh
寒暄|hán xuān|hàn huyên|hỏi han, chuyện trò|6|chao
奢侈|shē chǐ|xa xỉ|xa xỉ|6|mua
贿赂|huì lù|hối lộ|hối lộ|6|viec
垄断|lǒng duàn|lũng đoạn|độc quyền|6|viec
倡导|chàng dǎo|xướng đạo|khởi xướng|6|viec
弘扬|hóng yáng|hoằng dương|phát huy|6|hoc
典故|diǎn gù|điển cố|điển cố|6|hoc
渊源|yuān yuán|uyên nguyên|nguồn gốc|6|hoc
启蒙|qǐ méng|khải mông|khai sáng, vỡ lòng|6|hoc
生态|shēng tài|sinh thái|sinh thái|6|troi
蔓延|màn yán|mạn diên|lan rộng|6|troi
旱灾|hàn zāi|hạn tai|hạn hán|6|troi
烹饪|pēng rèn|phanh nhẫm|nấu nướng|6|an
佳肴|jiā yáo|giai hào|món ngon|6|an
川流不息|chuān liú bù xī|xuyên lưu bất tức|tấp nập không ngớt|6|di
颠簸|diān bǒ|điên bá|xóc nảy|6|di
疲惫|pí bèi|bì bị|mệt mỏi rã rời|6|suckhoe
免疫|miǎn yì|miễn dịch|miễn dịch|6|suckhoe
惭愧|cán kuì|tàm quý|hổ thẹn|6|camxuc
沮丧|jǔ sàng|trở táng|chán nản|6|camxuc
谨慎|jǐn shèn|cẩn thận|thận trọng|6|camxuc
欣慰|xīn wèi|hân úy|vui mừng yên lòng|6|camxuc
鉴赏|jiàn shǎng|giám thưởng|thưởng thức, thẩm định|6|sothich
陶瓷|táo cí|đào từ|gốm sứ|6|nha
孝顺|xiào shùn|hiếu thuận|hiếu thảo|6|giadinh
刹那|chà nà|sát na|khoảnh khắc|6|so
`;

const VOCAB = VOCAB_RAW.trim().split('\n').map((l, i) => {
  const [hz, py, hv, vi, hsk, topic] = l.split('|');
  return { id: i, hz, py, hv, vi, hsk: +hsk, topic };
});

/* ===== Ngữ pháp HSK =====
   Ví dụ: [câu tách token bằng dấu cách, token trọng tâm trong [ ], pinyin, nghĩa] */
const LEVELS = [
  { id: 1, name: 'HSK 1', label: 'Nhập môn', desc: 'Câu đơn, câu hỏi cơ bản và những nhu cầu sinh hoạt quen thuộc.' },
  { id: 2, name: 'HSK 2', label: 'Sơ cấp', desc: 'Diễn đạt quá khứ, kinh nghiệm, so sánh và nguyên nhân.' },
  { id: 3, name: 'HSK 3', label: 'Tiền trung cấp', desc: 'Câu chữ 把, câu bị động và các loại bổ ngữ.' },
  { id: 4, name: 'HSK 4', label: 'Trung cấp', desc: 'Cấu trúc liên từ phức, nhấn mạnh và điều kiện.' },
  { id: 5, name: 'HSK 5', label: 'Trung cao cấp', desc: 'Lập luận, lựa chọn và sắc thái văn viết.' },
  { id: 6, name: 'HSK 6', label: 'Cao cấp', desc: 'Cấu trúc trang trọng, đánh giá và hàm ý tinh tế.' },
];

const GRAMMAR = [
  // ---------- HSK 1 ----------
  { id: 'g1-shi', level: 1, cat: 'Câu cơ bản', title: '是 – câu phán đoán', pattern: 'A + 是 + B',
    points: ['是 (shì) nối hai danh từ, tương đương “là”.', 'Phủ định: A + 不是 + B.', 'Không dùng 是 trước tính từ: nói 我很高兴, không nói ✗我是高兴.'],
    examples: [
      ['我 [是] 学生 。', 'Wǒ shì xuésheng.', 'Tôi là học sinh.'],
      ['他 [是] 老师 。', 'Tā shì lǎoshī.', 'Anh ấy là giáo viên.'],
      ['她 不 [是] 医生 。', 'Tā bú shì yīshēng.', 'Cô ấy không phải bác sĩ.'],
      ['这 [是] 我 的 书 。', 'Zhè shì wǒ de shū.', 'Đây là sách của tôi.'],
      ['我们 [是] 朋友 。', 'Wǒmen shì péngyou.', 'Chúng tôi là bạn bè.'],
    ], distractors: ['有', '在', '很', '的'] },
  { id: 'g1-ma', level: 1, cat: 'Câu hỏi', title: '吗 – câu hỏi có/không', pattern: 'Câu trần thuật + 吗？',
    points: ['Thêm 吗 (ma) vào cuối câu trần thuật để thành câu hỏi có/không.', 'Trật tự từ giữ nguyên, không cần cấu trúc “có… không”.', 'Trả lời bằng cách lặp lại động từ/tính từ: 是 / 不是, 忙 / 不忙.'],
    examples: [
      ['你 是 中国人 [吗] ？', 'Nǐ shì Zhōngguórén ma?', 'Bạn là người Trung Quốc à?'],
      ['你 喜欢 喝 茶 [吗] ？', 'Nǐ xǐhuan hē chá ma?', 'Bạn có thích uống trà không?'],
      ['他 是 你 爸爸 [吗] ？', 'Tā shì nǐ bàba ma?', 'Ông ấy là bố bạn à?'],
      ['你 今天 忙 [吗] ？', 'Nǐ jīntiān máng ma?', 'Hôm nay bạn có bận không?'],
      ['你 会 说 汉语 [吗] ？', 'Nǐ huì shuō Hànyǔ ma?', 'Bạn có biết nói tiếng Hán không?'],
    ], distractors: ['呢', '的', '了', '吧'] },
  { id: 'g1-bu', level: 1, cat: 'Phủ định', title: '不 và 没 – hai cách phủ định', pattern: '不 + V/Adj  ·  没 + V / 没有',
    points: ['不 (bù) phủ định hiện tại, tương lai, thói quen, ý muốn.', '没 (méi) phủ định việc đã xảy ra, hoặc phủ định 有 (没有 = không có).', '不 đọc thành bú trước thanh 4: 不是 bú shì, 不去 bú qù.'],
    examples: [
      ['我 [不] 喜欢 喝 咖啡 。', 'Wǒ bù xǐhuan hē kāfēi.', 'Tôi không thích uống cà phê.'],
      ['他 明天 [不] 去 学校 。', 'Tā míngtiān bú qù xuéxiào.', 'Ngày mai anh ấy không đến trường.'],
      ['我 [没] 有 钱 。', 'Wǒ méi yǒu qián.', 'Tôi không có tiền.'],
      ['昨天 我 [没] 去 商店 。', 'Zuótiān wǒ méi qù shāngdiàn.', 'Hôm qua tôi đã không đi cửa hàng.'],
      ['这 个 菜 [不] 贵 。', 'Zhè ge cài bú guì.', 'Món này không đắt.'],
    ], distractors: ['不', '没', '很', '也'] },
  { id: 'g1-de', level: 1, cat: 'Trợ từ', title: '的 – sở hữu và định ngữ', pattern: 'Định ngữ + 的 + Danh từ',
    points: ['的 (de) đứng giữa định ngữ và danh từ: 我的书 = sách của tôi.', 'Trật tự ngược tiếng Việt: phần bổ nghĩa đứng TRƯỚC danh từ.', 'Với người thân, quan hệ gần gũi có thể bỏ 的: 我妈妈, 我们学校.'],
    examples: [
      ['这 是 我 [的] 手机 。', 'Zhè shì wǒ de shǒujī.', 'Đây là điện thoại của tôi.'],
      ['她 是 我 [的] 老师 。', 'Tā shì wǒ de lǎoshī.', 'Cô ấy là giáo viên của tôi.'],
      ['那 是 谁 [的] 书 ？', 'Nà shì shéi de shū?', 'Kia là sách của ai?'],
      ['我 喜欢 红色 [的] 衣服 。', 'Wǒ xǐhuan hóngsè de yīfu.', 'Tôi thích quần áo màu đỏ.'],
      ['他 是 我 [的] 好 朋友 。', 'Tā shì wǒ de hǎo péngyou.', 'Anh ấy là bạn tốt của tôi.'],
    ], distractors: ['是', '了', '吗', '得'] },
  { id: 'g1-wh', level: 1, cat: 'Câu hỏi', title: '什么 · 谁 · 哪儿 – đại từ nghi vấn', pattern: 'Từ để hỏi đặt đúng vị trí thông tin cần hỏi',
    points: ['什么 (shénme) = gì; 谁 (shéi) = ai; 哪儿 (nǎr) = đâu.', 'Từ để hỏi đứng đúng vị trí câu trả lời, không đảo lên đầu câu.', 'Câu đã có đại từ nghi vấn thì KHÔNG thêm 吗.'],
    examples: [
      ['你 叫 [什么] 名字 ？', 'Nǐ jiào shénme míngzi?', 'Bạn tên là gì?'],
      ['他 是 [谁] ？', 'Tā shì shéi?', 'Anh ấy là ai?'],
      ['你 去 [哪儿] ？', 'Nǐ qù nǎr?', 'Bạn đi đâu?'],
      ['你 想 吃 [什么] ？', 'Nǐ xiǎng chī shénme?', 'Bạn muốn ăn gì?'],
      ['[谁] 是 你 的 老师 ？', 'Shéi shì nǐ de lǎoshī?', 'Ai là giáo viên của bạn?'],
      ['你 家 在 [哪儿] ？', 'Nǐ jiā zài nǎr?', 'Nhà bạn ở đâu?'],
    ], distractors: ['什么', '谁', '哪儿', '吗'] },
  { id: 'g1-num', level: 1, cat: 'Số & lượng từ', title: 'Số đếm, 几 / 多少 và lượng từ', pattern: 'Số + Lượng từ + Danh từ',
    points: ['Giữa số và danh từ BẮT BUỘC có lượng từ: 三个人, 两本书.', '几 (jǐ) hỏi số lượng nhỏ (dưới 10), cần lượng từ; 多少 (duōshao) hỏi số lớn hoặc giá tiền.', 'Số 2 trước lượng từ đọc là 两 (liǎng), không dùng 二.'],
    examples: [
      ['我 有 三 [个] 朋友 。', 'Wǒ yǒu sān ge péngyou.', 'Tôi có ba người bạn.'],
      ['你 家 有 [几] 口 人 ？', 'Nǐ jiā yǒu jǐ kǒu rén?', 'Nhà bạn có mấy người?'],
      ['这 本 书 [多少] 钱 ？', 'Zhè běn shū duōshao qián?', 'Quyển sách này bao nhiêu tiền?'],
      ['我 买 了 两 [本] 书 。', 'Wǒ mǎi le liǎng běn shū.', 'Tôi đã mua hai quyển sách.'],
      ['你 有 [几] 个 孩子 ？', 'Nǐ yǒu jǐ ge háizi?', 'Bạn có mấy đứa con?'],
    ], distractors: ['个', '本', '几', '多少', '张'] },
  { id: 'g1-zai', level: 1, cat: 'Giới từ', title: '在 – chỉ nơi chốn', pattern: 'S + 在 + Địa điểm + V',
    points: ['在 (zài) làm động từ: “ở” (我在家).', 'Làm giới từ: cụm 在 + địa điểm đứng TRƯỚC động từ chính.', 'Người Việt hay nói ngược ✗我学习在学校 – phải là 我在学校学习.'],
    examples: [
      ['我 [在] 家 。', 'Wǒ zài jiā.', 'Tôi ở nhà.'],
      ['他 [在] 学校 学习 汉语 。', 'Tā zài xuéxiào xuéxí Hànyǔ.', 'Anh ấy học tiếng Hán ở trường.'],
      ['猫 [在] 桌子 下面 。', 'Māo zài zhuōzi xiàmiàn.', 'Con mèo ở dưới gầm bàn.'],
      ['我们 [在] 饭店 吃饭 。', 'Wǒmen zài fàndiàn chīfàn.', 'Chúng tôi ăn cơm ở nhà hàng.'],
      ['妈妈 [在] 医院 工作 。', 'Māma zài yīyuàn gōngzuò.', 'Mẹ làm việc ở bệnh viện.'],
    ], distractors: ['是', '有', '去', '到'] },
  { id: 'g1-modal', level: 1, cat: 'Năng nguyện', title: '想 · 会 · 能 – muốn, biết, có thể', pattern: 'S + 想/会/能 + V',
    points: ['想 (xiǎng): muốn, mong muốn.', '会 (huì): biết làm (kỹ năng do học mà có).', '能 (néng): có thể (năng lực hoặc điều kiện cho phép).'],
    examples: [
      ['我 [想] 去 中国 。', 'Wǒ xiǎng qù Zhōngguó.', 'Tôi muốn đi Trung Quốc.'],
      ['她 [会] 说 汉语 。', 'Tā huì shuō Hànyǔ.', 'Cô ấy biết nói tiếng Hán.'],
      ['明天 你 [能] 来 吗 ？', 'Míngtiān nǐ néng lái ma?', 'Ngày mai bạn có thể đến không?'],
      ['我 不 [会] 游泳 。', 'Wǒ bú huì yóuyǒng.', 'Tôi không biết bơi.'],
      ['我 [想] 喝 一 杯 茶 。', 'Wǒ xiǎng hē yì bēi chá.', 'Tôi muốn uống một cốc trà.'],
    ], distractors: ['想', '会', '能'] },
  // ---------- HSK 2 ----------
  { id: 'g2-le', level: 2, cat: 'Thể động từ', title: '了 – hành động đã hoàn thành', pattern: 'V + 了 (+ tân ngữ)  ·  câu + 了',
    points: ['了 sau động từ: hành động đã hoàn thành.', '了 cuối câu: tình huống thay đổi (下雨了 = mưa rồi).', 'Phủ định dùng 没 và BỎ 了: 我没买.'],
    examples: [
      ['我 买 [了] 一 件 衣服 。', 'Wǒ mǎi le yí jiàn yīfu.', 'Tôi đã mua một chiếc áo.'],
      ['他 吃 [了] 三 个 苹果 。', 'Tā chī le sān ge píngguǒ.', 'Anh ấy đã ăn ba quả táo.'],
      ['昨天 我 看 [了] 一 个 电影 。', 'Zuótiān wǒ kàn le yí ge diànyǐng.', 'Hôm qua tôi đã xem một bộ phim.'],
      ['下雨 [了] 。', 'Xià yǔ le.', 'Mưa rồi.'],
      ['她 已经 走 [了] 。', 'Tā yǐjīng zǒu le.', 'Cô ấy đã đi rồi.'],
    ], distractors: ['过', '着', '的', '呢'] },
  { id: 'g2-guo', level: 2, cat: 'Thể động từ', title: '过 – đã từng (kinh nghiệm)', pattern: 'V + 过',
    points: ['过 (guo) diễn tả trải nghiệm đã từng có trong quá khứ.', 'Phủ định: 没 + V + 过 (giữ 过).', 'Câu hỏi: V过…吗？ / V过…没有？'],
    examples: [
      ['我 去 [过] 北京 。', 'Wǒ qù guo Běijīng.', 'Tôi đã từng đến Bắc Kinh.'],
      ['你 吃 [过] 中国 菜 吗 ？', 'Nǐ chī guo Zhōngguó cài ma?', 'Bạn đã từng ăn món Trung Quốc chưa?'],
      ['我 没 看 [过] 这 个 电影 。', 'Wǒ méi kàn guo zhè ge diànyǐng.', 'Tôi chưa từng xem bộ phim này.'],
      ['他 学 [过] 汉语 。', 'Tā xué guo Hànyǔ.', 'Anh ấy từng học tiếng Hán.'],
    ], distractors: ['了', '着', '在'] },
  { id: 'g2-zhengzai', level: 2, cat: 'Thể động từ', title: '正在…呢 – đang làm', pattern: 'S + 正在/在 + V (+ 呢)',
    points: ['正在 (zhèngzài) nhấn mạnh hành động đang diễn ra.', 'Có thể thêm 呢 cuối câu cho tự nhiên.', 'Phủ định: 没在 + V.'],
    examples: [
      ['我 [正在] 吃饭 呢 。', 'Wǒ zhèngzài chīfàn ne.', 'Tôi đang ăn cơm.'],
      ['他 [正在] 看 电视 呢 。', 'Tā zhèngzài kàn diànshì ne.', 'Anh ấy đang xem ti vi.'],
      ['妈妈 [正在] 做 饭 。', 'Māma zhèngzài zuò fàn.', 'Mẹ đang nấu cơm.'],
      ['外面 [正在] 下雨 。', 'Wàimiàn zhèngzài xià yǔ.', 'Bên ngoài đang mưa.'],
    ], distractors: ['已经', '刚才', '过'] },
  { id: 'g2-bi', level: 2, cat: 'So sánh', title: '比 – so sánh hơn', pattern: 'A + 比 + B + Adj (+ mức độ)',
    points: ['比 (bǐ) = “hơn”, nhưng đứng TRƯỚC đối tượng so sánh.', 'Không dùng 很/非常 sau 比 (✗我比他很高); dùng 更, 还 hoặc 一点儿, 多了.', 'Phủ định: A 没有 B + Adj.'],
    examples: [
      ['我 [比] 他 高 。', 'Wǒ bǐ tā gāo.', 'Tôi cao hơn anh ấy.'],
      ['今天 [比] 昨天 冷 。', 'Jīntiān bǐ zuótiān lěng.', 'Hôm nay lạnh hơn hôm qua.'],
      ['这 件 衣服 [比] 那 件 贵 。', 'Zhè jiàn yīfu bǐ nà jiàn guì.', 'Chiếc áo này đắt hơn chiếc kia.'],
      ['哥哥 [比] 我 大 三 岁 。', 'Gēge bǐ wǒ dà sān suì.', 'Anh trai lớn hơn tôi ba tuổi.'],
    ], distractors: ['跟', '很', '对', '和'] },
  { id: 'g2-yaole', level: 2, cat: 'Thời thể', title: '要…了 / 快…了 – sắp sửa', pattern: '(快)要 + V + 了',
    points: ['要…了, 快…了, 快要…了 đều nghĩa “sắp… rồi”.', 'Khi có thời gian cụ thể (明天, 下个月) chỉ dùng 要…了, không dùng 快…了.'],
    examples: [
      ['火车 [要] 开 了 。', 'Huǒchē yào kāi le.', 'Tàu sắp chạy rồi.'],
      ['[快] 下雨 了 。', 'Kuài xià yǔ le.', 'Sắp mưa rồi.'],
      ['我 明天 就 [要] 回国 了 。', 'Wǒ míngtiān jiù yào huí guó le.', 'Ngày mai tôi sắp về nước rồi.'],
      ['电影 [快] 开始 了 。', 'Diànyǐng kuài kāishǐ le.', 'Phim sắp bắt đầu rồi.'],
    ], distractors: ['要', '快', '在', '过'] },
  { id: 'g2-yinwei', level: 2, cat: 'Liên từ', title: '因为…所以… – vì… nên…', pattern: '因为 + nguyên nhân，所以 + kết quả',
    points: ['Tiếng Trung thường dùng cặp đôi 因为…所以…, có thể lược một vế.', '所以 đứng đầu vế kết quả, trước chủ ngữ.'],
    examples: [
      ['[因为] 下雨 ， 所以 我 没 去 。', 'Yīnwèi xià yǔ, suǒyǐ wǒ méi qù.', 'Vì trời mưa nên tôi không đi.'],
      ['因为 他 生病 了 ， [所以] 没 来 上课 。', 'Yīnwèi tā shēngbìng le, suǒyǐ méi lái shàngkè.', 'Vì anh ấy bị ốm nên không đến lớp.'],
      ['[因为] 太 贵 ， 所以 我 不 买 。', 'Yīnwèi tài guì, suǒyǐ wǒ bù mǎi.', 'Vì đắt quá nên tôi không mua.'],
      ['因为 我 喜欢 中国 文化 ， [所以] 学 汉语 。', 'Yīnwèi wǒ xǐhuan Zhōngguó wénhuà, suǒyǐ xué Hànyǔ.', 'Vì tôi thích văn hóa Trung Quốc nên học tiếng Hán.'],
    ], distractors: ['因为', '所以', '但是', '如果'] },
  { id: 'g2-de3', level: 2, cat: 'Bổ ngữ', title: '得 – bổ ngữ trình độ', pattern: 'V + 得 + (很) Adj  ·  (V) O + V + 得 + Adj',
    points: ['得 (de) nối động từ với lời đánh giá mức độ.', 'Có tân ngữ thì lặp động từ: 她唱歌唱得很好.', 'Phân biệt 的 (trước danh từ), 地 (trước động từ), 得 (sau động từ).'],
    examples: [
      ['他 说 [得] 很 快 。', 'Tā shuō de hěn kuài.', 'Anh ấy nói rất nhanh.'],
      ['她 唱 歌 唱 [得] 很 好 。', 'Tā chàng gē chàng de hěn hǎo.', 'Cô ấy hát rất hay.'],
      ['你 汉语 说 [得] 真 好 ！', 'Nǐ Hànyǔ shuō de zhēn hǎo!', 'Bạn nói tiếng Hán giỏi thật!'],
      ['我 今天 起 [得] 很 早 。', 'Wǒ jīntiān qǐ de hěn zǎo.', 'Hôm nay tôi dậy rất sớm.'],
    ], distractors: ['的', '地', '了'] },
  // ---------- HSK 3 ----------
  { id: 'g3-ba', level: 3, cat: 'Câu đặc biệt', title: 'Câu chữ 把 – xử lý đối tượng', pattern: 'S + 把 + O + V + thành phần khác',
    points: ['把 (bǎ) đưa tân ngữ lên trước động từ, nhấn mạnh việc tác động lên nó.', 'Động từ không đứng trơ trọi: cần 了, bổ ngữ, 在/给 + …', 'Phủ định đặt trước 把: 我没把作业写完.'],
    examples: [
      ['请 [把] 门 关 上 。', 'Qǐng bǎ mén guān shang.', 'Làm ơn đóng cửa lại.'],
      ['我 [把] 作业 写 完 了 。', 'Wǒ bǎ zuòyè xiě wán le.', 'Tôi đã làm xong bài tập.'],
      ['他 [把] 钱 放 在 桌子 上 。', 'Tā bǎ qián fàng zài zhuōzi shang.', 'Anh ấy để tiền lên bàn.'],
      ['你 [把] 手机 给 我 。', 'Nǐ bǎ shǒujī gěi wǒ.', 'Bạn đưa điện thoại cho tôi.'],
    ], distractors: ['被', '给', '从'] },
  { id: 'g3-bei', level: 3, cat: 'Câu đặc biệt', title: 'Câu bị động 被', pattern: 'O + 被 (+ tác nhân) + V + thành phần khác',
    points: ['被 (bèi) = “bị/được”, thường mang sắc thái không mong muốn.', 'Tác nhân có thể lược: 我的手机被偷了.', 'Sau động từ thường có 了 hoặc bổ ngữ.'],
    examples: [
      ['我 的 手机 [被] 偷 了 。', 'Wǒ de shǒujī bèi tōu le.', 'Điện thoại của tôi bị trộm rồi.'],
      ['蛋糕 [被] 弟弟 吃 了 。', 'Dàngāo bèi dìdi chī le.', 'Bánh ngọt bị em trai ăn mất rồi.'],
      ['他 [被] 老师 批评 了 。', 'Tā bèi lǎoshī pīpíng le.', 'Cậu ấy bị thầy giáo phê bình.'],
      ['窗户 [被] 风 吹 开 了 。', 'Chuānghu bèi fēng chuī kāi le.', 'Cửa sổ bị gió thổi bật ra.'],
    ], distractors: ['把', '对', '从'] },
  { id: 'g3-result', level: 3, cat: 'Bổ ngữ', title: 'Bổ ngữ kết quả 完 · 到 · 懂', pattern: 'V + 完/到/懂 (+ 了)',
    points: ['完 (wán): làm xong; 到 (dào): đạt được, tìm thấy; 懂 (dǒng): hiểu.', 'Phủ định dùng 没: 我没听懂.', 'Bổ ngữ cho biết KẾT QUẢ, điều tiếng Việt thường diễn đạt bằng “xong, thấy, được”.'],
    examples: [
      ['我 看 [完] 这 本 书 了 。', 'Wǒ kàn wán zhè běn shū le.', 'Tôi đã đọc xong quyển sách này.'],
      ['你 听 [懂] 了 吗 ？', 'Nǐ tīng dǒng le ma?', 'Bạn nghe hiểu chưa?'],
      ['我 找 [到] 钥匙 了 。', 'Wǒ zhǎo dào yàoshi le.', 'Tôi tìm thấy chìa khóa rồi.'],
      ['作业 我 写 [完] 了 。', 'Zuòyè wǒ xiě wán le.', 'Bài tập tôi viết xong rồi.'],
    ], distractors: ['完', '懂', '到', '过'] },
  { id: 'g3-direction', level: 3, cat: 'Bổ ngữ', title: 'Bổ ngữ xu hướng 来 / 去', pattern: 'V + 来/去',
    points: ['来: hướng về phía người nói; 去: rời xa người nói.', 'Kết hợp: 上来, 下去, 进来, 出去, 回来…', 'Tân ngữ chỉ nơi chốn đặt trước 来/去: 回家去, 进教室来.'],
    examples: [
      ['你 快 下 [来] 吧 ！', 'Nǐ kuài xià lái ba!', 'Bạn mau xuống đây đi! (người nói ở dưới)'],
      ['他 回 家 [去] 了 。', 'Tā huí jiā qù le.', 'Anh ấy về nhà rồi (rời xa người nói).'],
      ['请 进 [来] 。', 'Qǐng jìn lái.', 'Mời vào.'],
      ['他 从 楼上 走 下 [来] 了 。', 'Tā cóng lóushàng zǒu xià lái le.', 'Anh ấy từ trên lầu đi xuống (về phía người nói).'],
    ], distractors: ['来', '去', '到', '过'] },
  { id: 'g3-yue', level: 3, cat: 'Mức độ', title: '越来越 – càng ngày càng', pattern: 'S + 越来越 + Adj/V tâm lý',
    points: ['越来越 (yuè lái yuè) diễn tả mức độ tăng dần theo thời gian.', 'Không thêm 很/非常 sau 越来越.', 'Mở rộng: 越 A 越 B = càng A càng B.'],
    examples: [
      ['天气 [越来越] 冷 了 。', 'Tiānqì yuè lái yuè lěng le.', 'Thời tiết càng ngày càng lạnh.'],
      ['她 [越来越] 漂亮 了 。', 'Tā yuè lái yuè piàoliang le.', 'Cô ấy càng ngày càng xinh.'],
      ['我 的 汉语 [越来越] 好 。', 'Wǒ de Hànyǔ yuè lái yuè hǎo.', 'Tiếng Hán của tôi càng ngày càng tốt.'],
      ['东西 [越来越] 贵 了 。', 'Dōngxi yuè lái yuè guì le.', 'Đồ đạc càng ngày càng đắt.'],
    ], distractors: ['比较', '一边', '一点儿'] },
  { id: 'g3-suiran', level: 3, cat: 'Liên từ', title: '虽然…但是… – tuy… nhưng…', pattern: '虽然 A，但是/可是 B',
    points: ['Biểu thị nhượng bộ; tiếng Trung thường dùng đủ cặp.', '虽然 đứng trước hoặc sau chủ ngữ vế 1; 但是 đứng đầu vế 2.', 'Có thể kết hợp 还是 / 也 ở vế sau.'],
    examples: [
      ['[虽然] 很 累 ， 但是 我 很 高兴 。', 'Suīrán hěn lèi, dànshì wǒ hěn gāoxìng.', 'Tuy rất mệt nhưng tôi rất vui.'],
      ['虽然 下雨 了 ， [但是] 他 还是 来 了 。', 'Suīrán xià yǔ le, dànshì tā háishi lái le.', 'Tuy trời mưa nhưng anh ấy vẫn đến.'],
      ['[虽然] 汉语 很 难 ， 但是 很 有意思 。', 'Suīrán Hànyǔ hěn nán, dànshì hěn yǒu yìsi.', 'Tuy tiếng Hán khó nhưng rất thú vị.'],
      ['虽然 这 件 衣服 很 贵 ， [但是] 质量 很 好 。', 'Suīrán zhè jiàn yīfu hěn guì, dànshì zhìliàng hěn hǎo.', 'Tuy chiếc áo này đắt nhưng chất lượng rất tốt.'],
    ], distractors: ['虽然', '但是', '因为', '如果'] },
  // ---------- HSK 4 ----------
  { id: 'g4-lian', level: 4, cat: 'Nhấn mạnh', title: '连…都/也 – ngay cả… cũng', pattern: '连 + đối tượng nhấn mạnh + 都/也 + V',
    points: ['Nhấn mạnh trường hợp cực đoan để suy ra điều khác.', 'Thường đi với phủ định: 连一块钱都没有.'],
    examples: [
      ['他 [连] 一 块 钱 都 没有 。', 'Tā lián yí kuài qián dōu méiyǒu.', 'Anh ta ngay cả một đồng cũng không có.'],
      ['这 个 问题 [连] 孩子 都 知道 。', 'Zhè ge wèntí lián háizi dōu zhīdào.', 'Vấn đề này ngay cả trẻ con cũng biết.'],
      ['我 忙 得 [连] 饭 都 没 吃 。', 'Wǒ máng de lián fàn dōu méi chī.', 'Tôi bận đến mức cơm cũng chưa ăn.'],
      ['他 [连] 一 个 汉字 也 不 认识 。', 'Tā lián yí ge Hànzì yě bú rènshi.', 'Anh ấy ngay cả một chữ Hán cũng không biết.'],
    ], distractors: ['就', '才', '把'] },
  { id: 'g4-budan', level: 4, cat: 'Liên từ', title: '不但…而且… – không những… mà còn', pattern: '不但 A，而且 B',
    points: ['Biểu thị quan hệ tăng tiến.', 'Cùng chủ ngữ: chủ ngữ đặt trước 不但; khác chủ ngữ: 不但 đặt trước chủ ngữ 1.'],
    examples: [
      ['她 [不但] 漂亮 ， 而且 很 聪明 。', 'Tā búdàn piàoliang, érqiě hěn cōngming.', 'Cô ấy không những xinh đẹp mà còn rất thông minh.'],
      ['这 家 饭店 的 菜 不但 便宜 ， [而且] 好吃 。', 'Zhè jiā fàndiàn de cài búdàn piányi, érqiě hǎochī.', 'Món ăn nhà hàng này không những rẻ mà còn ngon.'],
      ['他 [不但] 会 说 汉语 ， 而且 会 说 日语 。', 'Tā búdàn huì shuō Hànyǔ, érqiě huì shuō Rìyǔ.', 'Anh ấy không những biết tiếng Hán mà còn biết tiếng Nhật.'],
      ['学 汉语 不但 有用 ， [而且] 有意思 。', 'Xué Hànyǔ búdàn yǒuyòng, érqiě yǒu yìsi.', 'Học tiếng Hán không những có ích mà còn thú vị.'],
    ], distractors: ['不但', '而且', '虽然', '因为'] },
  { id: 'g4-jishi', level: 4, cat: 'Liên từ', title: '即使…也… – cho dù… cũng', pattern: '即使 + giả thiết，(S) + 也 + kết quả',
    points: ['Nêu giả thiết, kết quả không thay đổi.', '也 đứng sau chủ ngữ của vế 2.'],
    examples: [
      ['[即使] 下雨 ， 我 也 要 去 。', 'Jíshǐ xià yǔ, wǒ yě yào qù.', 'Cho dù trời mưa tôi cũng phải đi.'],
      ['即使 很 累 ， 他 [也] 坚持 跑步 。', 'Jíshǐ hěn lèi, tā yě jiānchí pǎobù.', 'Cho dù rất mệt anh ấy vẫn kiên trì chạy bộ.'],
      ['[即使] 失败 了 ， 也 没 关系 。', 'Jíshǐ shībài le, yě méi guānxi.', 'Cho dù thất bại cũng không sao.'],
      ['即使 你 不 说 ， 我 [也] 知道 。', 'Jíshǐ nǐ bù shuō, wǒ yě zhīdào.', 'Cho dù bạn không nói tôi cũng biết.'],
    ], distractors: ['即使', '也', '就', '所以'] },
  { id: 'g4-zhiyao', level: 4, cat: 'Liên từ', title: '只要…就… – chỉ cần… là', pattern: '只要 + điều kiện，(S) + 就 + kết quả',
    points: ['只要…就: điều kiện đủ (chỉ cần có là được).', 'Phân biệt 只有…才: điều kiện duy nhất (chỉ khi… mới).'],
    examples: [
      ['[只要] 努力 ， 就 能 成功 。', 'Zhǐyào nǔlì, jiù néng chénggōng.', 'Chỉ cần cố gắng là có thể thành công.'],
      ['只要 你 来 ， 我 [就] 高兴 。', 'Zhǐyào nǐ lái, wǒ jiù gāoxìng.', 'Chỉ cần bạn đến là tôi vui.'],
      ['[只要] 有 时间 ， 我 就 去 看 你 。', 'Zhǐyào yǒu shíjiān, wǒ jiù qù kàn nǐ.', 'Chỉ cần có thời gian là tôi đến thăm bạn.'],
      ['只要 多 练习 ， 你 的 汉语 [就] 会 越来越 好 。', 'Zhǐyào duō liànxí, nǐ de Hànyǔ jiù huì yuè lái yuè hǎo.', 'Chỉ cần luyện nhiều, tiếng Hán của bạn sẽ ngày càng tốt.'],
    ], distractors: ['只要', '就', '只有', '才'] },
  { id: 'g4-wulun', level: 4, cat: 'Liên từ', title: '无论…都… – bất kể… đều', pattern: '无论 + từ nghi vấn/lựa chọn，(S) + 都 + V',
    points: ['Vế 无论 thường chứa từ nghi vấn (谁, 什么, 哪儿, 多…) hoặc “A 还是 B”.', 'Vế sau dùng 都 hoặc 也.'],
    examples: [
      ['[无论] 多 忙 ， 他 都 坚持 学习 。', 'Wúlùn duō máng, tā dōu jiānchí xuéxí.', 'Dù bận đến đâu anh ấy cũng kiên trì học.'],
      ['无论 你 去 哪儿 ， 我 [都] 跟 你 去 。', 'Wúlùn nǐ qù nǎr, wǒ dōu gēn nǐ qù.', 'Dù bạn đi đâu tôi cũng đi cùng bạn.'],
      ['[无论] 天气 怎么样 ， 我们 都 去 。', 'Wúlùn tiānqì zěnmeyàng, wǒmen dōu qù.', 'Bất kể thời tiết thế nào chúng ta đều đi.'],
      ['无论 是 谁 ， [都] 要 遵守 规定 。', 'Wúlùn shì shéi, dōu yào zūnshǒu guīdìng.', 'Bất kể là ai cũng phải tuân thủ quy định.'],
    ], distractors: ['无论', '都', '虽然', '就'] },
  // ---------- HSK 5 ----------
  { id: 'g5-ningke', level: 5, cat: 'Lựa chọn', title: '宁可…也不… – thà… chứ không', pattern: '宁可 A，也不 B',
    points: ['Cân nhắc hai phương án đều không tốt, chọn A và kiên quyết loại B.', 'Biến thể: 宁可 A，也要 B (thà chịu A để đạt B).'],
    examples: [
      ['我 [宁可] 走路 ， 也 不 坐 他 的 车 。', 'Wǒ nìngkě zǒulù, yě bú zuò tā de chē.', 'Tôi thà đi bộ chứ không ngồi xe của anh ta.'],
      ['他 [宁可] 饿 着 ， 也 不 吃 快餐 。', 'Tā nìngkě è zhe, yě bù chī kuàicān.', 'Anh ấy thà nhịn đói chứ không ăn đồ ăn nhanh.'],
      ['宁可 少 赚 钱 ， [也] 不 做 违法 的 事 。', 'Nìngkě shǎo zhuàn qián, yě bú zuò wéifǎ de shì.', 'Thà kiếm ít tiền chứ không làm việc phạm pháp.'],
      ['我 [宁可] 自己 做 ， 也 不 麻烦 别人 。', 'Wǒ nìngkě zìjǐ zuò, yě bù máfan biérén.', 'Tôi thà tự làm chứ không làm phiền người khác.'],
    ], distractors: ['宁可', '也', '即使', '只要'] },
  { id: 'g5-hekuang', level: 5, cat: 'Lập luận', title: '何况 – huống chi', pattern: 'A 都/尚且…，何况 B (呢)',
    points: ['Dùng trường hợp A để suy ra B càng hiển nhiên hơn.', 'Vế trước thường có 都, 也, 尚且; vế sau hay kết thúc bằng 呢.'],
    examples: [
      ['大人 都 搬 不 动 ， [何况] 孩子 呢 ？', 'Dàrén dōu bān bu dòng, hékuàng háizi ne?', 'Người lớn còn không khiêng nổi, huống chi trẻ con?'],
      ['这么 简单 的 题 他 都 不 会 ， [何况] 难 的 呢 ？', 'Zhème jiǎndān de tí tā dōu bú huì, hékuàng nán de ne?', 'Đề dễ thế này cậu ta còn không làm được, huống chi đề khó?'],
      ['中国人 都 觉得 难 ， [何况] 外国人 。', 'Zhōngguórén dōu juéde nán, hékuàng wàiguórén.', 'Người Trung Quốc còn thấy khó, huống chi người nước ngoài.'],
    ], distractors: ['所以', '因此', '而且'] },
  { id: 'g5-nanmian', level: 5, cat: 'Sắc thái', title: '难免 – khó tránh khỏi', pattern: '(S) + 难免 + (会) + V',
    points: ['Diễn tả điều gần như chắc chắn xảy ra do hoàn cảnh.', 'Thường đi với 会, 有些, 有点儿.'],
    examples: [
      ['第一 次 做 ， [难免] 会 出错 。', 'Dì-yī cì zuò, nánmiǎn huì chūcuò.', 'Lần đầu làm khó tránh khỏi sai sót.'],
      ['刚 到 国外 ， [难免] 有点儿 不 习惯 。', 'Gāng dào guówài, nánmiǎn yǒudiǎnr bù xíguàn.', 'Mới ra nước ngoài khó tránh khỏi chưa quen.'],
      ['人 [难免] 会 犯 错误 。', 'Rén nánmiǎn huì fàn cuòwù.', 'Con người khó tránh khỏi mắc lỗi.'],
      ['工作 太 多 ， [难免] 有 压力 。', 'Gōngzuò tài duō, nánmiǎn yǒu yālì.', 'Công việc quá nhiều khó tránh khỏi áp lực.'],
    ], distractors: ['难道', '未必', '必须'] },
  { id: 'g5-yiwei', level: 5, cat: 'Văn viết', title: '以…为… – lấy… làm…', pattern: '以 + A + 为 + B',
    points: ['Cấu trúc văn viết: coi A là B, lấy A làm B.', 'Hay gặp: 以…为主, 以…为荣, 以…为例, 以…为榜样.'],
    examples: [
      ['我们 要 [以] 学习 为 主 。', 'Wǒmen yào yǐ xuéxí wéi zhǔ.', 'Chúng ta phải lấy việc học làm chính.'],
      ['这 家 公司 [以] 质量 为 第一 。', 'Zhè jiā gōngsī yǐ zhìliàng wéi dì-yī.', 'Công ty này đặt chất lượng lên hàng đầu.'],
      ['他 [以] 老师 为 榜样 。', 'Tā yǐ lǎoshī wéi bǎngyàng.', 'Cậu ấy lấy thầy giáo làm tấm gương.'],
      ['我们 以 安全 [为] 第一 。', 'Wǒmen yǐ ānquán wéi dì-yī.', 'Chúng tôi đặt an toàn lên hàng đầu.'],
    ], distractors: ['以', '为', '把', '对', '给'] },
  // ---------- HSK 6 ----------
  { id: 'g6-yuqi', level: 6, cat: 'Lựa chọn', title: '与其…不如… – thay vì… chi bằng', pattern: '与其 A，不如 B',
    points: ['So sánh hai lựa chọn, người nói nghiêng về B.', 'Khác 宁可: 与其…不如 thiên về khuyên nhủ, lý trí.'],
    examples: [
      ['[与其] 在 家 睡觉 ， 不如 出去 走走 。', 'Yǔqí zài jiā shuìjiào, bùrú chūqu zǒuzou.', 'Thay vì ngủ ở nhà, chi bằng ra ngoài đi dạo.'],
      ['与其 等待 机会 ， [不如] 自己 创造 机会 。', 'Yǔqí děngdài jīhuì, bùrú zìjǐ chuàngzào jīhuì.', 'Thay vì chờ cơ hội, chi bằng tự tạo ra cơ hội.'],
      ['[与其] 抱怨 ， 不如 改变 。', 'Yǔqí bàoyuàn, bùrú gǎibiàn.', 'Thay vì than phiền, chi bằng thay đổi.'],
      ['与其 花 钱 买 ， [不如] 自己 做 。', 'Yǔqí huā qián mǎi, bùrú zìjǐ zuò.', 'Thay vì tốn tiền mua, chi bằng tự làm.'],
    ], distractors: ['与其', '不如', '虽然', '即使', '而且'] },
  { id: 'g6-buzhiyu', level: 6, cat: 'Đánh giá', title: '不至于 – không đến mức', pattern: 'S + 不至于 + V/Adj',
    points: ['Phủ định khả năng sự việc phát triển tới mức nghiêm trọng.', 'Câu hỏi tu từ: 至于吗？ = có cần đến mức đó không?'],
    examples: [
      ['他 [不至于] 连 这个 都 不 知道 吧 。', 'Tā bú zhìyú lián zhège dōu bù zhīdào ba.', 'Anh ấy chắc không đến mức ngay cả cái này cũng không biết chứ.'],
      ['只是 小 感冒 ， [不至于] 住院 。', 'Zhǐshì xiǎo gǎnmào, bú zhìyú zhùyuàn.', 'Chỉ là cảm nhẹ, không đến mức phải nằm viện.'],
      ['问题 [不至于] 这么 严重 。', 'Wèntí bú zhìyú zhème yánzhòng.', 'Vấn đề không đến mức nghiêm trọng như vậy.'],
    ], distractors: ['不得不', '难怪', '不仅'] },
  { id: 'g6-weimian', level: 6, cat: 'Đánh giá', title: '未免 – có phần (quá)', pattern: 'S + 未免 + (太/有点儿) + Adj',
    points: ['Đánh giá uyển chuyển rằng điều gì đó hơi quá mức, mang ý không tán thành.', 'Thường đi với 太…了, 有点儿, 过于.'],
    examples: [
      ['你 这样 说 [未免] 太 过分 了 。', 'Nǐ zhèyàng shuō wèimiǎn tài guòfèn le.', 'Bạn nói như vậy thì có phần quá đáng.'],
      ['这 个 价格 [未免] 太 高 了 。', 'Zhè ge jiàgé wèimiǎn tài gāo le.', 'Giá này có phần quá cao.'],
      ['他 的 要求 [未免] 太 多 了 。', 'Tā de yāoqiú wèimiǎn tài duō le.', 'Yêu cầu của anh ta có phần quá nhiều.'],
    ], distractors: ['难道', '何况', '以免'] },

  /* ========== MỞ RỘNG ========== */
  // ---------- HSK 3 (bổ sung) ----------
  { id: 'g3-yibian', level: 3, cat: 'Liên từ', title: '一边…一边… – vừa… vừa…', pattern: 'S + 一边 V1，一边 V2',
    points: ['Diễn tả hai hành động diễn ra cùng lúc.', 'Thường dùng với động từ hành động cụ thể; khẩu ngữ có thể rút gọn thành 边…边….', 'Phân biệt 又…又… dùng cho tính chất: 又便宜又好吃.'],
    examples: [
      ['他 [一边] 吃饭 ， 一边 看 电视 。', 'Tā yìbiān chīfàn, yìbiān kàn diànshì.', 'Anh ấy vừa ăn cơm vừa xem ti vi.'],
      ['妈妈 一边 做饭 ， [一边] 唱歌 。', 'Māma yìbiān zuòfàn, yìbiān chànggē.', 'Mẹ vừa nấu cơm vừa hát.'],
      ['我们 [一边] 走 ， 一边 聊天 。', 'Wǒmen yìbiān zǒu, yìbiān liáotiān.', 'Chúng tôi vừa đi vừa trò chuyện.'],
      ['她 喜欢 一边 听 音乐 ， [一边] 写 作业 。', 'Tā xǐhuan yìbiān tīng yīnyuè, yìbiān xiě zuòyè.', 'Cô ấy thích vừa nghe nhạc vừa làm bài tập.'],
    ], distractors: ['一边', '一起', '一样', '一直'] },
  { id: 'g3-chule', level: 3, cat: 'Liên từ', title: '除了…以外 – ngoài… ra', pattern: '除了 A (以外)，还/也 … · 除了 A (以外)，都 …',
    points: ['除了…还/也: bao gồm A và thêm cái khác (ngoài A ra còn…).', '除了…都: loại trừ A (trừ A ra, tất cả đều…).', '以外 có thể lược bỏ.'],
    examples: [
      ['[除了] 汉语 以外 ， 我 还 学 英语 。', 'Chúle Hànyǔ yǐwài, wǒ hái xué Yīngyǔ.', 'Ngoài tiếng Hán ra, tôi còn học tiếng Anh.'],
      ['除了 他 以外 ， 大家 [都] 来 了 。', 'Chúle tā yǐwài, dàjiā dōu lái le.', 'Trừ anh ấy ra, mọi người đều đến rồi.'],
      ['[除了] 星期天 ， 我 每天 都 工作 。', 'Chúle xīngqītiān, wǒ měitiān dōu gōngzuò.', 'Trừ Chủ nhật, ngày nào tôi cũng làm việc.'],
      ['除了 苹果 ， 我 [还] 买 了 香蕉 。', 'Chúle píngguǒ, wǒ hái mǎi le xiāngjiāo.', 'Ngoài táo, tôi còn mua chuối.'],
    ], distractors: ['除了', '都', '还', '因为', '就'] },
  { id: 'g3-ruguo', level: 3, cat: 'Liên từ', title: '如果…就… – nếu… thì…', pattern: '如果 + giả thiết，(S) + 就 + kết quả',
    points: ['Câu điều kiện giả thiết; 就 đứng sau chủ ngữ của vế 2.', 'Khẩu ngữ hay dùng 要是…就…; có thể thêm 的话: 如果…的话.'],
    examples: [
      ['[如果] 明天 下雨 ， 我们 就 不 去 了 。', 'Rúguǒ míngtiān xià yǔ, wǒmen jiù bú qù le.', 'Nếu mai trời mưa thì chúng ta không đi nữa.'],
      ['如果 你 有 时间 ， [就] 来 我 家 吧 。', 'Rúguǒ nǐ yǒu shíjiān, jiù lái wǒ jiā ba.', 'Nếu bạn có thời gian thì đến nhà tôi chơi nhé.'],
      ['[如果] 你 不 舒服 ， 就 去 医院 。', 'Rúguǒ nǐ bù shūfu, jiù qù yīyuàn.', 'Nếu bạn thấy khó chịu thì đi bệnh viện.'],
      ['如果 太 贵 ， 我 [就] 不 买 。', 'Rúguǒ tài guì, wǒ jiù bù mǎi.', 'Nếu đắt quá thì tôi không mua.'],
    ], distractors: ['如果', '就', '虽然', '但是', '所以'] },
  { id: 'g3-yiyang', level: 3, cat: 'So sánh', title: '跟…一样 – giống như, bằng', pattern: 'A + 跟 + B + (不) 一样 (+ Adj)',
    points: ['So sánh ngang bằng: A 跟 B 一样 + tính từ (cao bằng, nóng như…).', 'Phủ định đặt 不 trước 一样: 跟…不一样 = khác với.', '跟 có thể thay bằng 和.'],
    examples: [
      ['我 [跟] 你 一样 高 。', 'Wǒ gēn nǐ yíyàng gāo.', 'Tôi cao bằng bạn.'],
      ['这 件 衣服 跟 那 件 [一样] 。', 'Zhè jiàn yīfu gēn nà jiàn yíyàng.', 'Chiếc áo này giống chiếc kia.'],
      ['我 的 想法 [跟] 你 不 一样 。', 'Wǒ de xiǎngfǎ gēn nǐ bù yíyàng.', 'Suy nghĩ của tôi khác bạn.'],
      ['今天 跟 昨天 [一样] 热 。', 'Jīntiān gēn zuótiān yíyàng rè.', 'Hôm nay nóng như hôm qua.'],
    ], distractors: ['跟', '一样', '比', '很', '一起'] },
  // ---------- HSK 4 (bổ sung) ----------
  { id: 'g4-zhiyou', level: 4, cat: 'Liên từ', title: '只有…才… – chỉ khi… mới', pattern: '只有 + điều kiện duy nhất，(S) + 才 + kết quả',
    points: ['Nhấn mạnh điều kiện bắt buộc, thiếu nó thì không có kết quả.', 'Đi cặp với 才, không dùng 就 (✗只有…就…).', 'So sánh: 只要…就 = chỉ cần (điều kiện đủ).'],
    examples: [
      ['[只有] 多 练习 ， 才 能 说 好 汉语 。', 'Zhǐyǒu duō liànxí, cái néng shuō hǎo Hànyǔ.', 'Chỉ có luyện nhiều mới nói giỏi tiếng Hán được.'],
      ['只有 你 来 ， 他 [才] 会 高兴 。', 'Zhǐyǒu nǐ lái, tā cái huì gāoxìng.', 'Chỉ khi bạn đến anh ấy mới vui.'],
      ['[只有] 通过 考试 ， 才 能 拿到 证书 。', 'Zhǐyǒu tōngguò kǎoshì, cái néng nádào zhèngshū.', 'Chỉ khi thi đỗ mới nhận được chứng chỉ.'],
      ['只有 努力 学习 ， 你 [才] 能 进步 。', 'Zhǐyǒu nǔlì xuéxí, nǐ cái néng jìnbù.', 'Chỉ có chăm chỉ học bạn mới tiến bộ được.'],
    ], distractors: ['只有', '才', '只要', '就'] },
  { id: 'g4-jiran', level: 4, cat: 'Liên từ', title: '既然…就… – đã… thì…', pattern: '既然 + sự thật đã biết，(S) + 就 + kết luận',
    points: ['Vế 1 là sự thật đã xảy ra hoặc đã biết (khác 如果 là giả thiết).', 'Vế 2 thường là lời khuyên, đề nghị, kết luận.'],
    examples: [
      ['[既然] 你 不 舒服 ， 就 回家 休息 吧 。', 'Jìrán nǐ bù shūfu, jiù huíjiā xiūxi ba.', 'Đã thấy khó chịu thì về nhà nghỉ đi.'],
      ['既然 决定 了 ， [就] 不要 后悔 。', 'Jìrán juédìng le, jiù búyào hòuhuǐ.', 'Đã quyết định rồi thì đừng hối hận.'],
      ['[既然] 来 了 ， 就 多 住 几 天 。', 'Jìrán lái le, jiù duō zhù jǐ tiān.', 'Đã đến rồi thì ở thêm mấy ngày.'],
      ['既然 你 知道 了 ， 我 [就] 不 说 了 。', 'Jìrán nǐ zhīdào le, wǒ jiù bù shuō le.', 'Bạn đã biết rồi thì tôi không nói nữa.'],
    ], distractors: ['既然', '就', '虽然', '而且', '才'] },
  { id: 'g4-jinguan', level: 4, cat: 'Liên từ', title: '尽管…还是… – mặc dù… vẫn', pattern: '尽管 A，(S) + 还是/也/却 + B',
    points: ['Nhượng bộ trên sự thật có thật, sắc thái mạnh và trang trọng hơn 虽然.', 'Vế sau thường có 还是, 也, 却, 仍然.'],
    examples: [
      ['[尽管] 天气 很 冷 ， 他 还是 去 跑步 了 。', 'Jǐnguǎn tiānqì hěn lěng, tā háishi qù pǎobù le.', 'Mặc dù trời rất lạnh, anh ấy vẫn đi chạy bộ.'],
      ['尽管 工作 很 忙 ， 她 [还是] 每天 学习 。', 'Jǐnguǎn gōngzuò hěn máng, tā háishi měitiān xuéxí.', 'Mặc dù công việc rất bận, cô ấy vẫn học mỗi ngày.'],
      ['[尽管] 失败 了 很 多 次 ， 他 也 没有 放弃 。', 'Jǐnguǎn shībài le hěn duō cì, tā yě méiyǒu fàngqì.', 'Mặc dù thất bại nhiều lần, anh ấy cũng không bỏ cuộc.'],
      ['尽管 很 难 ， 我 [还是] 想 试试 。', 'Jǐnguǎn hěn nán, wǒ háishi xiǎng shìshi.', 'Mặc dù rất khó, tôi vẫn muốn thử.'],
    ], distractors: ['尽管', '还是', '因为', '所以', '就'] },
  { id: 'g4-shenzhi', level: 4, cat: 'Nhấn mạnh', title: '甚至 – thậm chí', pattern: '…，甚至 + (连) + trường hợp cực đoan + 也/都 …',
    points: ['Đưa ra ví dụ nổi bật nhất để nhấn mạnh mức độ.', 'Hay kết hợp với 连…都/也 và 也.'],
    examples: [
      ['他 很 忙 ， [甚至] 周末 也 工作 。', 'Tā hěn máng, shènzhì zhōumò yě gōngzuò.', 'Anh ấy rất bận, thậm chí cuối tuần cũng làm việc.'],
      ['这 首 歌 很 有名 ， [甚至] 孩子 都 会 唱 。', 'Zhè shǒu gē hěn yǒumíng, shènzhì háizi dōu huì chàng.', 'Bài hát này rất nổi tiếng, thậm chí trẻ con cũng biết hát.'],
      ['他 累 得 [甚至] 站 不 起来 了 。', 'Tā lèi de shènzhì zhàn bu qǐlái le.', 'Anh ấy mệt đến mức thậm chí không đứng dậy nổi.'],
      ['她 没 吃 早饭 ， [甚至] 连 水 都 没 喝 。', 'Tā méi chī zǎofàn, shènzhì lián shuǐ dōu méi hē.', 'Cô ấy chưa ăn sáng, thậm chí đến nước cũng chưa uống.'],
    ], distractors: ['所以', '因为', '然后'] },
  // ---------- HSK 5 (bổ sung) ----------
  { id: 'g5-yidan', level: 5, cat: 'Điều kiện', title: '一旦…就… – một khi… thì', pattern: '一旦 + tình huống，(S) + 就 + hệ quả',
    points: ['Giả định một thời điểm bước ngoặt, khi xảy ra thì hệ quả theo ngay.', 'Thường dùng cho tình huống quan trọng hoặc không mong muốn.'],
    examples: [
      ['[一旦] 决定 了 ， 就 要 坚持 下去 。', 'Yídàn juédìng le, jiù yào jiānchí xiàqu.', 'Một khi đã quyết định thì phải kiên trì đến cùng.'],
      ['一旦 失去 信任 ， [就] 很 难 再 找 回来 。', 'Yídàn shīqù xìnrèn, jiù hěn nán zài zhǎo huílai.', 'Một khi mất lòng tin thì rất khó lấy lại.'],
      ['[一旦] 发生 火灾 ， 请 马上 打 119 。', 'Yídàn fāshēng huǒzāi, qǐng mǎshàng dǎ yāo yāo jiǔ.', 'Một khi xảy ra hỏa hoạn, hãy gọi ngay 119.'],
      ['习惯 一旦 养成 ， [就] 不 容易 改变 。', 'Xíguàn yídàn yǎngchéng, jiù bù róngyì gǎibiàn.', 'Thói quen một khi đã hình thành thì không dễ thay đổi.'],
    ], distractors: ['一旦', '就', '虽然', '即使'] },
  { id: 'g5-jiyou', level: 5, cat: 'Liên từ', title: '既…又… – vừa… lại…', pattern: 'S + 既 A 又 B',
    points: ['Hai tính chất/trạng thái cùng tồn tại, văn phong trang trọng hơn 又…又….', 'A và B thường cùng loại (cùng tích cực hoặc cùng tiêu cực).'],
    examples: [
      ['她 [既] 聪明 又 漂亮 。', 'Tā jì cōngming yòu piàoliang.', 'Cô ấy vừa thông minh lại vừa xinh đẹp.'],
      ['这 个 办法 既 简单 [又] 有效 。', 'Zhè ge bànfǎ jì jiǎndān yòu yǒuxiào.', 'Cách này vừa đơn giản lại hiệu quả.'],
      ['他 [既] 是 我 的 老师 ， 又 是 我 的 朋友 。', 'Tā jì shì wǒ de lǎoshī, yòu shì wǒ de péngyou.', 'Ông ấy vừa là thầy vừa là bạn của tôi.'],
      ['这里 的 菜 既 便宜 [又] 好吃 。', 'Zhèlǐ de cài jì piányi yòu hǎochī.', 'Món ăn ở đây vừa rẻ lại ngon.'],
    ], distractors: ['既', '又', '就', '才', '再'] },
  { id: 'g5-fouze', level: 5, cat: 'Lập luận', title: '否则 – nếu không thì', pattern: 'Yêu cầu/điều kiện，否则 + hậu quả',
    points: ['Nêu hậu quả nếu điều kiện ở vế trước không được thực hiện.', 'Đồng nghĩa khẩu ngữ: 不然, 要不然.', 'Hay đi với 除非: 除非 A，否则 B.'],
    examples: [
      ['快 走 吧 ， [否则] 要 迟到 了 。', 'Kuài zǒu ba, fǒuzé yào chídào le.', 'Đi nhanh lên, nếu không sẽ muộn đấy.'],
      ['你 得 多 穿 点儿 ， [否则] 会 感冒 的 。', 'Nǐ děi duō chuān diǎnr, fǒuzé huì gǎnmào de.', 'Bạn phải mặc thêm vào, nếu không sẽ bị cảm.'],
      ['我们 必须 努力 ， [否则] 会 被 淘汰 。', 'Wǒmen bìxū nǔlì, fǒuzé huì bèi táotài.', 'Chúng ta phải nỗ lực, nếu không sẽ bị đào thải.'],
      ['除非 你 道歉 ， [否则] 她 不 会 原谅 你 。', 'Chúfēi nǐ dàoqiàn, fǒuzé tā bú huì yuánliàng nǐ.', 'Trừ phi bạn xin lỗi, nếu không cô ấy sẽ không tha thứ cho bạn.'],
    ], distractors: ['所以', '而且', '因此'] },
  { id: 'g5-chufei', level: 5, cat: 'Điều kiện', title: '除非…才/否则 – trừ phi', pattern: '除非 A，才 B · 除非 A，否则 (不) B',
    points: ['除非…才: chỉ khi A thì mới B.', '除非…否则: trừ khi A, bằng không thì B.', 'Hai cách nói cùng nhấn mạnh A là điều kiện duy nhất.'],
    examples: [
      ['[除非] 你 去 请 他 ， 他 才 会 来 。', 'Chúfēi nǐ qù qǐng tā, tā cái huì lái.', 'Trừ phi bạn đi mời, anh ấy mới đến.'],
      ['[除非] 下 大雨 ， 否则 比赛 照常 进行 。', 'Chúfēi xià dàyǔ, fǒuzé bǐsài zhàocháng jìnxíng.', 'Trừ khi mưa to, nếu không trận đấu vẫn diễn ra bình thường.'],
      ['除非 有 特殊 情况 ， 我 [才] 会 请假 。', 'Chúfēi yǒu tèshū qíngkuàng, wǒ cái huì qǐngjià.', 'Chỉ khi có tình huống đặc biệt tôi mới xin nghỉ.'],
      ['[除非] 你 告诉 我 ， 否则 我 不 会 知道 。', 'Chúfēi nǐ gàosu wǒ, fǒuzé wǒ bú huì zhīdào.', 'Trừ phi bạn nói cho tôi, nếu không tôi sẽ không biết.'],
    ], distractors: ['除非', '才', '只要', '就', '因为'] },
  // ---------- HSK 6 (bổ sung) ----------
  { id: 'g6-napa', level: 6, cat: 'Nhượng bộ', title: '哪怕…也… – dù cho… cũng', pattern: '哪怕 + giả thiết cực đoan，(S) + 也 + V',
    points: ['Giả thiết mức độ cực đoan nhất, kết quả vẫn không đổi; sắc thái khẩu ngữ, mạnh hơn 即使.', 'Hay đi với 再…再…, 只有, 一点儿.'],
    examples: [
      ['[哪怕] 再 苦 再 累 ， 我 也 要 坚持 。', 'Nǎpà zài kǔ zài lèi, wǒ yě yào jiānchí.', 'Dù có cực khổ mệt mỏi đến đâu, tôi cũng phải kiên trì.'],
      ['哪怕 只有 一点儿 希望 ， 我们 [也] 不 能 放弃 。', 'Nǎpà zhǐyǒu yìdiǎnr xīwàng, wǒmen yě bù néng fàngqì.', 'Dù chỉ còn chút hy vọng, chúng ta cũng không thể bỏ cuộc.'],
      ['[哪怕] 下 大雪 ， 他 也 每天 准时 上班 。', 'Nǎpà xià dàxuě, tā yě měitiān zhǔnshí shàngbān.', 'Dù tuyết rơi dày, ngày nào anh ấy cũng đi làm đúng giờ.'],
      ['哪怕 别人 不 理解 ， 我 [也] 会 做 下去 。', 'Nǎpà biérén bù lǐjiě, wǒ yě huì zuò xiàqu.', 'Dù người khác không hiểu, tôi cũng sẽ làm tiếp.'],
    ], distractors: ['哪怕', '也', '所以', '就', '才'] },
  { id: 'g6-yimian', level: 6, cat: 'Mục đích', title: '以免 – để tránh', pattern: 'Hành động phòng ngừa，以免 + điều không mong muốn',
    points: ['Vế sau là điều muốn tránh xảy ra.', 'Ngược nghĩa với 以便 (để tiện cho, để đạt được).', 'Văn viết; khẩu ngữ dùng 免得.'],
    examples: [
      ['出门 前 检查 一下 ， [以免] 忘 带 东西 。', 'Chūmén qián jiǎnchá yíxià, yǐmiǎn wàng dài dōngxi.', 'Kiểm tra trước khi ra ngoài để tránh quên đồ.'],
      ['开车 要 小心 ， [以免] 发生 事故 。', 'Kāichē yào xiǎoxīn, yǐmiǎn fāshēng shìgù.', 'Lái xe phải cẩn thận để tránh xảy ra tai nạn.'],
      ['请 保存 好 文件 ， [以免] 丢失 。', 'Qǐng bǎocún hǎo wénjiàn, yǐmiǎn diūshī.', 'Hãy lưu giữ tài liệu cẩn thận để tránh thất lạc.'],
      ['说话 要 注意 ， [以免] 引起 误会 。', 'Shuōhuà yào zhùyì, yǐmiǎn yǐnqǐ wùhuì.', 'Nói năng phải chú ý để tránh gây hiểu lầm.'],
    ], distractors: ['以便', '因此', '何况'] },
  { id: 'g6-wufei', level: 6, cat: 'Đánh giá', title: '无非 – chẳng qua là', pattern: 'S + 无非 + (是) + nội dung',
    points: ['Hạ thấp, giản lược sự việc: không ngoài, chẳng qua chỉ là.', 'Thường đi với 是, 而已, 罢了.'],
    examples: [
      ['他 说 这么 多 ， [无非] 是 想 让 你 帮忙 。', 'Tā shuō zhème duō, wúfēi shì xiǎng ràng nǐ bāngmáng.', 'Anh ta nói nhiều thế, chẳng qua là muốn bạn giúp.'],
      ['周末 我 [无非] 是 看看 书 ， 散散步 。', 'Zhōumò wǒ wúfēi shì kànkan shū, sànsanbù.', 'Cuối tuần tôi chẳng qua là đọc sách, đi dạo thôi.'],
      ['成功 的 秘诀 [无非] 是 坚持 。', 'Chénggōng de mìjué wúfēi shì jiānchí.', 'Bí quyết thành công chẳng qua là kiên trì.'],
    ], distractors: ['难免', '未必', '不禁'] },
  { id: 'g6-kuangqie', level: 6, cat: 'Lập luận', title: '况且 – hơn nữa, huống hồ', pattern: 'Lý do 1，况且 + lý do 2',
    points: ['Bổ sung thêm một lý do để củng cố lập luận.', 'Khác 何况: 何况 suy ra điều hiển nhiên hơn, 况且 chỉ thêm lý do.', 'Vế sau hay có 也, 还, 又.'],
    examples: [
      ['这 件 事 太 难 了 ， [况且] 时间 也 不 够 。', 'Zhè jiàn shì tài nán le, kuàngqiě shíjiān yě bú gòu.', 'Việc này quá khó, hơn nữa thời gian cũng không đủ.'],
      ['天 已经 黑 了 ， [况且] 还 下 着 雨 ， 别 走 了 。', 'Tiān yǐjīng hēi le, kuàngqiě hái xià zhe yǔ, bié zǒu le.', 'Trời đã tối rồi, hơn nữa còn đang mưa, đừng đi nữa.'],
      ['这 家 店 很 远 ， [况且] 价格 也 不 便宜 。', 'Zhè jiā diàn hěn yuǎn, kuàngqiě jiàgé yě bù piányi.', 'Cửa hàng này rất xa, hơn nữa giá cũng không rẻ.'],
    ], distractors: ['所以', '因此', '然而'] },
  { id: 'g6-bujin', level: 6, cat: 'Sắc thái', title: '不禁 – bất giác, không kìm được', pattern: '(Tác nhân)，S + 不禁 + V (cảm xúc)',
    points: ['Diễn tả phản ứng cảm xúc tự nhiên, không kìm nén được.', 'Thường đi với động từ như 笑, 哭, 想起, 感叹.'],
    examples: [
      ['听 到 这个 消息 ， 她 [不禁] 哭 了 起来 。', 'Tīng dào zhège xiāoxi, tā bùjīn kū le qǐlai.', 'Nghe tin này, cô ấy không kìm được bật khóc.'],
      ['看到 这么 美 的 风景 ， 我 [不禁] 停下 了 脚步 。', 'Kàndào zhème měi de fēngjǐng, wǒ bùjīn tíngxià le jiǎobù.', 'Nhìn cảnh đẹp như vậy, tôi bất giác dừng bước.'],
      ['想起 小时候 的 事 ， 他 [不禁] 笑 了 。', 'Xiǎngqǐ xiǎoshíhou de shì, tā bùjīn xiào le.', 'Nhớ lại chuyện hồi nhỏ, anh ấy bất giác bật cười.'],
    ], distractors: ['不得不', '不至于', '不仅'] },
];

/* ===== Bộ thủ thường gặp: [bộ, dạng biến thể, pinyin, tên Hán Việt, nghĩa, ví dụ] ===== */
const RADICALS = [
  ['人', '亻', 'rén', 'Nhân', 'người', ['你 · bạn', '他 · anh ấy', '休 · nghỉ']],
  ['口', '', 'kǒu', 'Khẩu', 'miệng', ['吃 · ăn', '喝 · uống', '叫 · gọi']],
  ['女', '', 'nǚ', 'Nữ', 'phụ nữ', ['妈 · mẹ', '姐 · chị', '好 · tốt']],
  ['子', '', 'zǐ', 'Tử', 'con', ['字 · chữ', '学 · học', '孩 · trẻ']],
  ['木', '', 'mù', 'Mộc', 'cây, gỗ', ['林 · rừng', '桌 · bàn', '椅 · ghế']],
  ['水', '氵', 'shuǐ', 'Thủy', 'nước', ['河 · sông', '游 · bơi', '洗 · rửa']],
  ['火', '灬', 'huǒ', 'Hỏa', 'lửa', ['热 · nóng', '照 · chiếu', '烧 · đốt']],
  ['土', '', 'tǔ', 'Thổ', 'đất', ['地 · đất', '场 · bãi', '城 · thành']],
  ['金', '钅', 'jīn', 'Kim', 'kim loại', ['钱 · tiền', '铁 · sắt', '钟 · chuông']],
  ['日', '', 'rì', 'Nhật', 'mặt trời, ngày', ['明 · sáng', '晴 · nắng', '时 · thời']],
  ['月', '', 'yuè', 'Nguyệt', 'trăng / thịt (⺼)', ['朋 · bạn', '脑 · não', '腿 · chân']],
  ['心', '忄', 'xīn', 'Tâm', 'tim, lòng', ['想 · nghĩ', '忙 · bận', '快 · nhanh']],
  ['手', '扌', 'shǒu', 'Thủ', 'tay', ['打 · đánh', '找 · tìm', '拿 · cầm']],
  ['言', '讠', 'yán', 'Ngôn', 'lời nói', ['说 · nói', '话 · lời', '语 · ngữ']],
  ['门', '', 'mén', 'Môn', 'cửa', ['问 · hỏi', '间 · gian', '闻 · nghe']],
  ['艸', '艹', 'cǎo', 'Thảo', 'cỏ', ['茶 · trà', '花 · hoa', '菜 · rau']],
  ['竹', '⺮', 'zhú', 'Trúc', 'tre', ['笔 · bút', '第 · thứ', '等 · đợi']],
  ['雨', '', 'yǔ', 'Vũ', 'mưa', ['雪 · tuyết', '雷 · sấm', '零 · số không']],
  ['车', '', 'chē', 'Xa', 'xe', ['辆 · chiếc', '轮 · bánh xe', '较 · so']],
  ['目', '', 'mù', 'Mục', 'mắt', ['看 · xem', '眼 · mắt', '睡 · ngủ']],
  ['足', '⻊', 'zú', 'Túc', 'chân', ['跑 · chạy', '跳 · nhảy', '路 · đường']],
  ['食', '饣', 'shí', 'Thực', 'ăn', ['饭 · cơm', '饿 · đói', '馆 · quán']],
  ['衣', '衤', 'yī', 'Y', 'áo', ['被 · chăn', '裤 · quần', '衬 · lót']],
  ['示', '礻', 'shì', 'Thị', 'thần, lễ', ['礼 · lễ', '视 · nhìn', '福 · phúc']],
  ['宀', '', 'mián', 'Miên', 'mái nhà', ['家 · nhà', '安 · an', '室 · phòng']],
  ['山', '', 'shān', 'Sơn', 'núi', ['岁 · tuổi', '岛 · đảo', '岸 · bờ']],
  ['石', '', 'shí', 'Thạch', 'đá', ['碗 · bát', '破 · vỡ', '础 · nền']],
  ['田', '', 'tián', 'Điền', 'ruộng', ['男 · nam', '界 · giới', '画 · vẽ']],
  ['力', '', 'lì', 'Lực', 'sức', ['动 · động', '加 · thêm', '助 · giúp']],
  ['刀', '刂', 'dāo', 'Đao', 'dao', ['到 · đến', '别 · khác', '刻 · khắc']],
  ['贝', '', 'bèi', 'Bối', 'vỏ sò, tiền', ['贵 · đắt', '货 · hàng', '账 · sổ sách']],
  ['玉', '王', 'yù', 'Ngọc', 'ngọc', ['玩 · chơi', '球 · bóng', '班 · lớp']],
  ['糸', '纟', 'mì', 'Mịch', 'sợi tơ', ['红 · đỏ', '给 · cho', '级 · cấp']],
  ['辵', '辶', 'chuò', 'Sước', 'bước đi', ['这 · này', '近 · gần', '远 · xa']],
  ['阜', '阝', 'fù', 'Phụ', 'gò đất (阝 bên trái)', ['阴 · âm', '院 · viện', '附 · phụ']],
  ['疒', '', 'nè', 'Nạch', 'bệnh tật', ['病 · bệnh', '疼 · đau', '痛 · đau']],
];

/* ===== Lượng từ ===== */
const MEASURES = [
  { mw: '个', py: 'gè', use: 'Chung nhất: người, đồ vật', items: [['人', 'người'], ['苹果', 'quả táo'], ['问题', 'vấn đề']] },
  { mw: '本', py: 'běn', use: 'Quyển: sách, vở', items: [['书', 'sách'], ['词典', 'từ điển'], ['杂志', 'tạp chí']] },
  { mw: '张', py: 'zhāng', use: 'Tấm, tờ: vật phẳng', items: [['纸', 'giấy'], ['桌子', 'bàn'], ['票', 'vé']] },
  { mw: '只', py: 'zhī', use: 'Con: động vật nhỏ', items: [['猫', 'mèo'], ['狗', 'chó'], ['鸟', 'chim']] },
  { mw: '条', py: 'tiáo', use: 'Vật dài, mảnh', items: [['鱼', 'cá'], ['路', 'con đường'], ['裤子', 'quần']] },
  { mw: '件', py: 'jiàn', use: 'Chiếc: áo; việc, sự kiện', items: [['衣服', 'quần áo'], ['事', 'việc'], ['礼物', 'món quà']] },
  { mw: '杯', py: 'bēi', use: 'Cốc, ly', items: [['茶', 'trà'], ['咖啡', 'cà phê'], ['水', 'nước']] },
  { mw: '辆', py: 'liàng', use: 'Chiếc: xe cộ', items: [['车', 'xe'], ['自行车', 'xe đạp'], ['出租车', 'taxi']] },
  { mw: '位', py: 'wèi', use: 'Vị: người (lịch sự)', items: [['老师', 'thầy cô'], ['客人', 'khách'], ['先生', 'ông']] },
  { mw: '双', py: 'shuāng', use: 'Đôi', items: [['鞋', 'giày'], ['筷子', 'đũa'], ['袜子', 'tất']] },
  { mw: '把', py: 'bǎ', use: 'Cái: vật có tay cầm', items: [['椅子', 'ghế'], ['伞', 'ô'], ['刀', 'dao']] },
  { mw: '支', py: 'zhī', use: 'Cây: vật dài cứng nhỏ', items: [['笔', 'bút'], ['烟', 'điếu thuốc'], ['牙膏', 'tuýp kem đánh răng']] },
  { mw: '家', py: 'jiā', use: 'Cơ sở kinh doanh', items: [['饭店', 'nhà hàng'], ['公司', 'công ty'], ['医院', 'bệnh viện']] },
  { mw: '台', py: 'tái', use: 'Máy móc, thiết bị', items: [['电脑', 'máy tính'], ['电视', 'ti vi'], ['空调', 'điều hòa']] },
  { mw: '封', py: 'fēng', use: 'Bức: thư', items: [['信', 'thư'], ['邮件', 'email']] },
  { mw: '朵', py: 'duǒ', use: 'Bông, đóa', items: [['花', 'hoa'], ['云', 'mây']] },
  { mw: '座', py: 'zuò', use: 'Tòa, ngọn: vật to, cố định', items: [['山', 'núi'], ['桥', 'cầu'], ['城市', 'thành phố']] },
];

/* ===== Phụ âm đầu pinyin ===== */
const INITIALS = [
  ['b', '爸', 'Như “p” tiếng Việt, không bật hơi'], ['p', '怕', '“p” bật hơi mạnh'], ['m', '妈', 'Như “m”'], ['f', '发', 'Như “ph”'],
  ['d', '大', 'Như “t”, không bật hơi'], ['t', '他', 'Như “th”, bật hơi'], ['n', '你', 'Như “n”'], ['l', '老', 'Như “l”'],
  ['g', '哥', 'Như “c/k”'], ['k', '课', 'Như “kh”, bật hơi'], ['h', '好', 'Giữa “h” và “kh”'],
  ['j', '鸡', 'Gần “ch” (chi), mặt lưỡi'], ['q', '七', 'Gần “ch”, bật hơi'], ['x', '西', 'Như “x”, mặt lưỡi'],
  ['zh', '中', 'Gần “tr”, uốn lưỡi'], ['ch', '吃', 'Gần “tr”, uốn lưỡi + bật hơi'], ['sh', '是', 'Gần “s”, uốn lưỡi'], ['r', '热', 'Gần “r/gi”, uốn lưỡi'],
  ['z', '字', 'Gần “ch” đầu lưỡi thẳng (dz)'], ['c', '菜', '“ts” bật hơi'], ['s', '四', 'Như “x”, đầu lưỡi'],
  ['y', '一', 'Như “d” giọng miền Nam / i'], ['w', '我', 'Như “u/oa”'],
];

const TONE_INFO = [
  { n: 1, mark: 'ā', name: 'Thanh 1 · Âm bình', contour: '5–5', path: 'M10 14 L90 14', vi: 'Cao và ngang, giữ đều như hát một nốt cao. Gần thanh ngang nhưng cao hơn.', ex: ['妈', 'mā', 'mẹ'] },
  { n: 2, mark: 'á', name: 'Thanh 2 · Dương bình', contour: '3–5', path: 'M10 40 L90 14', vi: 'Đi lên từ trung bình tới cao, giống thanh sắc tiếng Việt.', ex: ['麻', 'má', 'cây gai'] },
  { n: 3, mark: 'ǎ', name: 'Thanh 3 · Thượng thanh', contour: '2–1–4', path: 'M10 46 Q40 84 90 24', vi: 'Xuống thấp rồi lên, gần thanh hỏi. Khi nói nhanh thường chỉ đọc nửa thấp.', ex: ['马', 'mǎ', 'ngựa'] },
  { n: 4, mark: 'à', name: 'Thanh 4 · Khứ thanh', contour: '5–1', path: 'M10 14 L90 72', vi: 'Rơi mạnh từ cao xuống thấp, dứt khoát như ra lệnh; gần thanh huyền nhưng gắt.', ex: ['骂', 'mà', 'mắng'] },
  { n: 5, mark: 'a', name: 'Thanh nhẹ', contour: 'ngắn', path: 'M42 44 L58 44', vi: 'Ngắn, nhẹ, không nhấn; độ cao phụ thuộc âm tiết đứng trước.', ex: ['吗', 'ma', 'trợ từ hỏi'] },
];

const SANDHI = [
  ['3 + 3 → 2 + 3', '你好 nǐ hǎo → ní hǎo', 'Hai thanh 3 đi liền, thanh đầu đọc thành thanh 2.'],
  ['不 + thanh 4 → bú', '不是 bù shì → bú shì', '不 đọc thanh 2 khi đứng trước thanh 4.'],
  ['一 + thanh 4 → yí', '一个 yī gè → yí ge', '一 đọc thanh 2 trước thanh 4.'],
  ['一 + thanh 1/2/3 → yì', '一天 yì tiān · 一年 yì nián', '一 đọc thanh 4 trước thanh 1, 2, 3.'],
];

export const categories=['客厅','餐厅','卧室','书房与玄关','卫浴','厨房与家政','灯具与软装']
export const titles='直排沙发 L型沙发 异形沙发 环抱休闲椅 细腿休闲椅 高低茶几 异形茶几 小边几 圆餐桌 长餐桌 软包餐椅 细腿餐椅 吧椅 中岛操作台 分体靠背床 宽床头双人床 单人床 床头柜 床尾凳 梳妆台 梳妆凳 书桌 办公椅 开放书柜 玄关端景台 换鞋凳 组合收纳柜 独立浴缸 智能坐便器 壁挂坐便器 浴室柜 台上盆 淋浴花洒 淋浴隔断 橱柜组合 厨房水槽 燃气灶 双开门冰箱 嵌入式蒸烤箱 洗烘组合 落地灯 餐厅吊灯 床头台灯 褶皱窗帘 落地绿植 枝条花瓶 书籍与托盘 圆角地毯 卷帘 罗马帘 香格里拉帘'.split(' ')
export const slugs='sofa sectional sculptural lounge armchair nesting organic side-table dining-round dining-long dining-chair spindle-chair bar-stool island bed wide single bedside bed-bench vanity stool desk office-chair bookcase console entry-bench storage bathtub toilet wall-wc basin-cabinet washbasin shower screen kitchen sink cooktop fridge oven laundry floor-lamp pendant table-lamp curtain tree vase books rug blind-roller blind-roman blind-sheer'.split(' ')
// Reserved family numbers 16 and 17 keep the other CAD mappings stable.
export const options={1:['double','triple','four'],2:['chaise-left','chaise-right','corner-left','corner-right'],3:['sculptural'],9:[1.2,1.5,1.8],10:[1.6,2,2.4],14:[1.8,2.4,3],15:[1.5,1.8,2],16:[],17:[],19:[1.2,1.5,1.8],20:[1,1.2,1.5],22:[1.2,1.5,1.8],24:['bookcase'],25:[1.2,1.6,2],26:[.8,1,1.2],27:['wardrobe','entry','sideboard','tv'],28:[1.5,1.7,1.9],31:[.8,1.2,1.6],34:[1,1.4,1.8],35:[1.8,2.4,3],44:[1.8,2.4,3.6,4.8],48:[1.6,2,2.4]}
export const names={double:'双人',triple:'三人',four:'四人','chaise-left':'左贵妃','chaise-right':'右贵妃','corner-left':'左转角','corner-right':'右转角',sculptural:'异形',wardrobe:'衣柜',entry:'玄关柜',sideboard:'餐边柜',tv:'电视柜',bookcase:'书柜'}

// Fixed pieces from measured apartment geometry.
titles.push('弧端通顶衣柜','圆镜弧形梳妆台','六席转盘圆桌')
slugs.push('court-wardrobe','court-dresser','court-banquet')

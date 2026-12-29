import harbour from '../harbour/victoria.webp';
import civic from '../assets/places/cities0.webp';
import aqua from '../assets/places/bay-aqua.webp';
import rose from '../assets/places/bay-rose.webp';
import silver from '../assets/places/bay-silver.webp';

export const bay={
  name:'深圳湾',mode:2,center:.725,water:.735,
  views:[
    {name:'碧海流光',image:aqua},
    {name:'玫红夜幕',image:rose},
    {name:'银紫天际',image:silver}
  ]
};
export const places=[
  {name:'维多利亚港',image:harbour,mode:0,center:.74,water:.69},
  {name:'深圳市民中心',image:civic,mode:1,center:.54,water:1},
  bay
];

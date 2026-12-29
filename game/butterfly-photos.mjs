// Four original colourways, each belonging to a particular part of the walk.
export const species=[
 {id:'lawn',name:'柠檬蝶',edge:0x954122,wing:0xffbc28,light:0xfffa9c},
 {id:'grove',name:'桃花蝶',edge:0x842e60,wing:0xfa6194,light:0xffcfbb},
 {id:'pool',name:'水蓝蝶',edge:0x163e7d,wing:0x249fec,light:0x89ffff},
 {id:'peak',name:'星点蝶',edge:0x452b75,wing:0x996bf2,light:0xffdf71}
]

export const butterflyKey=i=>'little-duck-butterflies-v1-'+species[i].id
export const validButterfly=url=>typeof url==='string'&&url.length<200000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(url)

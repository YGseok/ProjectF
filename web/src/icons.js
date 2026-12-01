const shapes={
 healthy:'<path d="M12 21 3 12C-2 4 8 0 12 7c4-7 14-3 9 5Z" fill="#7bb17a" stroke="#376847" stroke-width="1.5"/><path d="m7 12 3 3 6-7" fill="none" stroke="#fffbea" stroke-width="2"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2" fill="#8fa4b2" stroke="#42596c" stroke-width="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#42596c" stroke-width="2"/><circle cx="12" cy="15" r="2" fill="#fff8df"/>',
 move:'<path d="M12 3v18M3 12h18m-9-9-3 3m3-3 3 3M3 12l3-3m-3 3 3 3m15-3-3-3m3 3-3 3m-6 6-3-3m3 3 3-3" stroke="#466b62" stroke-width="2" fill="none"/>',
 growth:'<path d="M12 22V10M12 15C3 17 2 9 3 6c7-1 10 3 9 9Zm0-4c0-8 6-10 10-9 0 7-4 11-10 9Z" fill="#91b868" stroke="#486f43" stroke-width="1.7"/>',
 evolve:'<path d="m12 2 2.5 6.5L21 11l-6.5 2.5L12 20l-2.5-6.5L3 11l6.5-2.5ZM20 16l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" fill="#c4a958" stroke="#8a6a27" stroke-width="1"/>',
 egg:'<path d="M12 2C7 2 3 11 3 15a9 7 0 0 0 18 0C21 11 17 2 12 2Z" fill="#f3edce" stroke="#8d8662" stroke-width="1.6"/><path d="m8 8 3 2-2 4-4-1m10 3 3-2 2 4-4 3" fill="#81aa77"/>',
 forest:'<path d="M10 21V5m5 16V7" stroke="#665637" stroke-width="3"/><path d="m10 2-8 13h16Zm5 3-6 13h13Z" fill="#689b60" stroke="#3c6541" stroke-width="1.5"/>',
 swamp:'<path d="M1 19q4-3 8 0t8 0 7 0M1 23q4-3 8 0t8 0 7 0" stroke="#6e9d9b" fill="none" stroke-width="2"/><path d="M8 18V4m7 14V1M5 4h6v7H5Zm7-3h6v7h-6Z" fill="#8c985a" stroke="#58663a" stroke-width="1.3"/>',
 coast:'<circle cx="18" cy="6" r="4" fill="#e7bd63"/><path d="M1 15q6-6 12 0t11 0v9H1Z" fill="#5aa6bd"/><path d="M1 18q6-6 12 0t11 0" stroke="#f0d496" fill="none" stroke-width="3"/>',
 water:'<path d="M1 6q4-4 8 0t8 0 7 0M1 13q4-4 8 0t8 0 7 0M1 20q4-4 8 0t8 0 7 0" fill="none" stroke="#468aa8" stroke-width="3"/>',
 mountain:'<path d="m1 22 9-19 6 11 3-7 5 15Z" fill="#92978b" stroke="#5c685a" stroke-width="1.5"/><path d="m7 9 3-6 3 6-3-2Z" fill="#e5e7d9"/>',
 'type-water':'<path d="M12 2C8 8 3 12 3 16a9 7 0 0 0 18 0C21 12 16 8 12 2Z" fill="#70b8d8" stroke="#327f9e" stroke-width="1.5"/>',
 'type-fire':'<path d="M13 1c4 8-1 7 3 12l3-5c8 14-4 17-10 14C-1 19 3 9 7 7c-1 6 3 8 4 3Z" fill="#de8861" stroke="#aa5838" stroke-width="1.3"/>',
 'type-poison':'<circle cx="12" cy="12" r="9" fill="#a688b8"/><circle cx="8" cy="10" r="2" fill="#f8e9ec"/><circle cx="16" cy="10" r="2" fill="#f8e9ec"/><path d="M7 16h10m-7-2v5m4-5v5" stroke="#f8e9ec" stroke-width="2"/>',
 'type-normal':'<circle cx="12" cy="12" r="9" fill="#b8b5a3" stroke="#777765" stroke-width="1.5"/><circle cx="12" cy="12" r="4" fill="#f4f0df"/>',
 'type-flying':'<path d="M22 3C7 1 1 9 4 20c5-2 13-5 18-17Z" fill="#9cafcd" stroke="#5c7193" stroke-width="1.5"/><path d="M5 19 17 7M7 14l7 1" stroke="#eef0e8" stroke-width="2"/>',
 'type-electric':'<path d="M13 1 3 14h8l-1 9L22 9h-9Z" fill="#e8c95d" stroke="#a88c31" stroke-width="1.4"/>',
 'type-ice':'<path d="M12 1v22M2 6l20 12M2 18 22 6M8 3l4 3 4-3M8 21l4-3 4 3" stroke="#65afc5" stroke-width="2" fill="none"/>',
 'type-psychic':'<path d="M18 18C5 28-5 6 8 3c15-4 17 16 6 15-8-1-6-10 0-8 4 1 1 6-1 4" fill="none" stroke="#bd7292" stroke-width="3"/>',
 health:'<path d="M8 3h8v5h5v8h-5v5H8v-5H3V8h5Z" fill="#cf7287" stroke="#853e59" stroke-width="1.5"/>',
 security:'<path d="m12 2 9 4v7c0 5-9 9-9 9S3 18 3 13V6Z" fill="#7494c4" stroke="#344e7b" stroke-width="2"/><path d="m12 6 2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1Z" fill="#eed27d"/>',
 exploration:'<circle cx="12" cy="12" r="9" fill="#d5c9e4" stroke="#665281" stroke-width="2"/><path d="m16 6-2 8-8 4 3-9Z" fill="#8770ae"/><path d="m16 6-2 8-5-5Z" fill="#f2eaca"/>',
 park:'<path d="M4 19V9l8-6 8 6v10Z" fill="#b1cbd2" stroke="#436777" stroke-width="2"/><path d="M10 20v-7h4v7" fill="#f3eccf"/>',
 lure:'<path d="M8 2h8v6l4 7v6H4v-6l4-7Z" fill="#b68ec7" stroke="#644478" stroke-width="2"/><path d="M8 2h8v4H8Z" fill="#d8ba72"/><path d="M7 15h10v4H7Z" fill="#e6caea"/>',
 captureBall:'<circle cx="12" cy="12" r="9" fill="#f5f2dc" stroke="#315778" stroke-width="2"/><path d="M3 12a9 9 0 0 1 18 0Z" fill="#6c93ce"/><path d="M3 12h18" stroke="#315778" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="#e9d885" stroke="#315778" stroke-width="2"/>',
 money:'<circle cx="12" cy="12" r="9" fill="#e9bd4f" stroke="#805a12" stroke-width="2"/><path d="M12 6v12M15 8h-4a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4H9" fill="none" stroke="#805a12" stroke-width="2"/>',
 food:'<path d="M12 7c-9-3-11 8-4 13 3 2 5 2 8 0 7-5 5-16-4-13" fill="#d66e67" stroke="#7d3c42" stroke-width="2"/><path d="M12 8c0-5 3-7 7-6-1 4-3 6-7 6" fill="#69a455" stroke="#376339" stroke-width="1.5"/>',
 plants:'<path d="M20 3C5 1 0 14 8 19S22 14 20 3Z" fill="#7ebd61" stroke="#315c35" stroke-width="2"/><path d="M5 22 17 8" stroke="#315c35" stroke-width="2"/>',
 insects:'<ellipse cx="12" cy="14" rx="6" ry="7" fill="#b49a5d" stroke="#5d512b" stroke-width="2"/><path d="M12 8v13M5 12 2 9m3 7-3 2m17-6 3-3m-3 7 3 2M9 6 7 3m8 3 2-3" stroke="#5d512b" stroke-width="2"/>',
 aquatic:'<path d="M4 12c4-8 11-8 15 0-4 8-11 8-15 0Zm15 0 4-5v10Z" fill="#62bdd1" stroke="#215e77" stroke-width="1.8"/><circle cx="8" cy="11" r="1.5" fill="#215e77"/>',
 visitors:'<circle cx="12" cy="6" r="4" fill="#658da2"/><path d="M4 22v-4a8 8 0 0 1 16 0v4" fill="#658da2" stroke="#315464" stroke-width="1.5"/>',
 pokemon:'<circle cx="12" cy="12" r="9" fill="#fff8de" stroke="#425b4c" stroke-width="2"/><path d="M3 12a9 9 0 0 1 18 0Z" fill="#d67667"/><path d="M3 12h18" stroke="#425b4c" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="#fff8de" stroke="#425b4c" stroke-width="2"/>',
 rating:'<path d="M12 21 3 12C-2 4 8 0 12 7c4-7 14-3 9 5Z" fill="#cb6a77" stroke="#7b3745" stroke-width="1.5"/>'
};
export const RESOURCE_NAMES={money:'자금',food:'먹이',plants:'식물',insects:'곤충',aquatic:'수생 먹이',visitors:'손님',pokemon:'포켓몬',rating:'만족도',lure:'유인향',captureBall:'특수 포획볼'};
export const TYPE_ICONS={'물':'type-water','풀':'plants','독':'type-poison','불꽃':'type-fire','벌레':'insects','노말':'type-normal','비행':'type-flying','전기':'type-electric','얼음':'type-ice','에스퍼':'type-psychic'};
export function icon(type){return `<svg class="resource-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${shapes[type]||shapes.money}</svg>`;}
export function amount(type,value){return `<span class="resource-amount">${icon(type)}<span>${RESOURCE_NAMES[type]} ${value}</span></span>`;}

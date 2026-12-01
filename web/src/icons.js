const shapes={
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
export function icon(type){return `<svg class="resource-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${shapes[type]||shapes.money}</svg>`;}
export function amount(type,value){return `<span class="resource-amount">${icon(type)}<span>${RESOURCE_NAMES[type]} ${value}</span></span>`;}

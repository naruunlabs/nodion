

const UI = './img/ui/';
export const goodsImg = (id, name) => `<img class="goods g-${id}" src="${UI}${id}.webp" alt="${name}" draggable="false">`;
export const foodImg = (id, sz) => `<img class="food" src="${UI}${id}.webp" style="width:${sz}px;height:${sz}px" alt="" draggable="false">`;

export const BASKET_BACK = UI + 'basket.webp', BASKET_FRONT = UI + 'basket_front.webp';

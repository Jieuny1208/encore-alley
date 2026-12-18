// 화면이 그려지기 전에 실행하는 짧은 스크립트. 서버 컴포넌트(layout)가 문자열로 읽어야 하므로 "use client" 파일에 두지 않는다.
/** 화면이 그려지기 전에 저장된 글자 크기를 적용한다 (깜빡임 방지) */
export const TEXT_SIZE_BOOT = `try{var s=[100,115,130][Number(localStorage.getItem("encore.text"))||0];if(s&&s!==100)document.documentElement.style.fontSize=s+"%"}catch(e){}`;

/** 화면이 그려지기 전에 테마를 적용한다 (깜빡임 방지). 고른 적이 없으면 밤 골목 색(다크)이 기본이다. 기기 설정이나 다른 창(체험 화면의 폰 틀)에서 바뀌어도 따라간다 */
export const THEME_BOOT = `try{var d=document.documentElement,q=matchMedia("(prefers-color-scheme: dark)"),p=function(){var v=localStorage.getItem("encore.theme");d.dataset.theme=v==="light"?"light":v==="system"?(q.matches?"dark":"light"):"dark"};p();q.addEventListener("change",p);addEventListener("storage",function(e){if(e.key==="encore.theme")p()})}catch(e){}`;

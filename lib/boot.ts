// 화면이 그려지기 전에 실행하는 짧은 스크립트. 서버 컴포넌트(layout)가 문자열로 읽어야 하므로 "use client" 파일에 두지 않는다.
/** 화면이 그려지기 전에 저장된 글자 크기를 적용한다 (깜빡임 방지) */
export const TEXT_SIZE_BOOT = `try{var n=Number(localStorage.getItem("encore.text"))||0,s=[100,120,135][n];if(s&&s!==100){document.documentElement.style.fontSize=s+"%";document.documentElement.dataset.text=String(n)}}catch(e){}`;

/** 화면이 그려지기 전에 테마를 적용한다 (깜빡임 방지). 고른 적이 없으면 밤 골목 색(다크)이 기본이다. 기기 설정이나 다른 창(체험 화면의 폰 틀)에서 바뀌어도 따라간다 */
export const THEME_BOOT = `try{var d=document.documentElement,q=matchMedia("(prefers-color-scheme: dark)"),p=function(){var v=localStorage.getItem("encore.theme");d.dataset.theme=v==="light"?"light":v==="system"?(q.matches?"dark":"light"):"dark"};p();q.addEventListener("change",p);addEventListener("storage",function(e){if(e.key==="encore.theme")p()})}catch(e){}`;

/** 화면이 그려지기 전에 지난번에 고른 역할을 적어 둔다. 사장님에게 관객용 첫 화면이 잠깐 보였다 바뀌지 않게 한다 */
export const ROLE_BOOT = `try{document.documentElement.dataset.role=localStorage.getItem("encore.role")||""}catch(e){}`;

// FitWorks 原型交互脚本
// 处理占位按钮(href="#")的点击,给出提示,避免"点击无反应"
document.addEventListener('click', function(e){
  var a = e.target.closest('a');
  if(a && a.getAttribute('href') === '#'){
    e.preventDefault();
    alert('此功能为原型占位,实际开发中实现');
  }
});

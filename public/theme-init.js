(function () {
  try {
    var salvo = localStorage.getItem('sigap_tema');
    var prefereEscuro =
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    var escuro = salvo === 'escuro' || (!salvo && prefereEscuro);
    if (escuro) {
      document.documentElement.classList.add('dark');
      document.documentElement.style.colorScheme = 'dark';
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', '#0A1B15');
    }
  } catch (e) {}
})();

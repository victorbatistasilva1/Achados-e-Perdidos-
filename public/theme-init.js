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
    }
  } catch (e) {}
})();

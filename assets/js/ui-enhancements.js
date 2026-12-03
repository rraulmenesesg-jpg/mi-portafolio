(() => {
  const navbar = document.querySelector('.navbar');
  const year = document.getElementById('current-year');

  if (year) year.textContent = new Date().getFullYear();

  const updateNavbar = () => {
    if (navbar) navbar.classList.toggle('scrolled', window.scrollY > 24);
  };
  updateNavbar();
  window.addEventListener('scroll', updateNavbar, { passive: true });

  document.querySelectorAll('#navbarNav .nav-link, #navbarNav .nav-cta').forEach((link) => {
    link.addEventListener('click', () => {
      const menu = document.getElementById('navbarNav');
      if (menu?.classList.contains('show') && window.bootstrap?.Collapse) {
        window.bootstrap.Collapse.getOrCreateInstance(menu).hide();
      }
    });
  });
})();

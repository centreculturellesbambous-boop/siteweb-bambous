import { useState, useEffect } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { subscribeToContent } from '../lib/contentService';
import { subscribeToCustomPages } from '../lib/pagesService';
import EditableText from './EditableText';
import initialContent from '../data/content.json';
import '../styles/Header.css';

const Header = () => {
  const [siteContent, setSiteContent] = useState(initialContent);
  const [customMenuLinks, setCustomMenuLinks] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  const isHome = pathname === '/';

  useEffect(() => {
    const unsubContent = subscribeToContent(({ content }) => {
      setSiteContent(content);
    });
    const unsubPages = subscribeToCustomPages(({ pages }) => {
      const visible = pages
        .filter((p) => p.published && p.showInMenu)
        .map((p) => ({ name: p.title, path: `/p/${p.slug}` }));
      setCustomMenuLinks(visible);
    });
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => {
      unsubContent();
      unsubPages();
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const { siteMetadata } = siteContent;

  const navLinks = [
    { name: 'Accueil', path: '/' },
    { name: 'À Propos', path: '/centre' },
    { name: 'Espaces', path: '/espaces' },
    { name: 'Formations', path: '/activites' },
    { name: 'Programmation', path: '/evenements' },
    { name: 'Galerie', path: '/galerie' },
    { name: 'Blog', path: '/blog' },
    { name: 'Soutien', path: '/soutien' },
    { name: 'Contact', path: '/contact' },
    ...customMenuLinks,
    { name: 'Admin', path: '/admin' },
  ];

  return (
    <header className={`header ${scrolled || !isHome ? 'scrolled' : ''}`}>
      <div className="container header-container">
        <Link to="/" className="logo" onClick={() => setIsOpen(false)}>
          <div className="logo-container">
            <div className="logo-circle">
              <EditableText fieldPath="siteMetadata.logo" value={siteMetadata.logo} type="image" label="Logo du Centre">
                <img src={siteMetadata.logo} alt="Logo" className="logo-image" />
              </EditableText>
            </div>
            <div className="logo-text-wrapper">
              <span className="logo-main">
                <EditableText fieldPath="siteMetadata.title" value={siteMetadata.title || 'CENTRE CULTUREL LES BAMBOUS'} label="Nom du Centre (Header)" />
              </span>
              <span className="logo-sub">
                <EditableText fieldPath="siteMetadata.subtitle" value={siteMetadata.subtitle || 'Idrissa Koné'} label="Sous-titre (Header)" />
              </span>
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="desktop-nav">
          <ul>
            {navLinks.map((link) => (
              <li key={link.name}>
                <NavLink
                  to={link.path}
                  className={({ isActive }) => isActive ? 'active-link' : ''}
                >
                  {link.name}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* Mobile Menu Button */}
        <button
          className="mobile-toggle"
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Menu"
        >
          {isOpen ? <X size={28} /> : <Menu size={28} />}
        </button>

        {/* Mobile Nav Overlay */}
        <AnimatePresence>
          {isOpen && (
            <motion.nav
              className="mobile-nav"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
            >
              <ul>
                {navLinks.map((link) => (
                  <li key={link.name}>
                    <NavLink
                      to={link.path}
                      onClick={() => setIsOpen(false)}
                      className={({ isActive }) => isActive ? 'active-link' : ''}
                    >
                      {link.name}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
};

export default Header;

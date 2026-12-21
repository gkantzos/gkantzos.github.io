import React from 'react';
import { Phone, Mail, Facebook, Twitter, Instagram, MapPin } from 'lucide-react';
import styles from './Footer.module.css';

const Footer: React.FC = () => {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.locations}>
          <h2>Our Locations</h2>
          <p>
            <MapPin size={16} /> 1234 Star Avenue, Los Angeles, CA 90001
          </p>
          <p>
            <MapPin size={16} /> 5678 Cinema Blvd, New York, NY 10001
          </p>
        </div>

        <div className={styles.contact}>
          <h2>Contact Us</h2>
          <p>
            <Phone size={16} /> +1 (555) 123-4567
          </p>
          <p>
            <Mail size={16} /> contact@movietime.com
          </p>
        </div>

        <div className={styles.links}>
          <div className={styles.socials}>
            <a
              aria-label="Facebook"
              href="https://facebook.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Facebook size={20} />
            </a>
            <a
              aria-label="Twitter"
              href="https://twitter.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Twitter size={20} />
            </a>
            <a
              aria-label="Instagram"
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Instagram size={20} />
            </a>
            <a className={styles.privacy} href="/privacy.html" lang="en">
              Privacy Policy
            </a>
          </div>

          <p className={styles.copy}>
            © {new Date().getFullYear()} MovieTime Cinemas. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

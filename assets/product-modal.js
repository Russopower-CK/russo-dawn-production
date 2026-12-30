if (!customElements.get('product-modal')) {
  customElements.define(
    'product-modal',
    class ProductModal extends ModalDialog {
      constructor() {
        super();
        this.activeIndex = 0;
        this.content = this.querySelector('.product-media-modal__content');
        this.thumbsList = this.querySelector('[data-lightbox-thumbs]');

        this.querySelector('[data-lightbox-prev]')?.addEventListener('click', () => this.step(-1));
        this.querySelector('[data-lightbox-next]')?.addEventListener('click', () => this.step(1));

        // The base modal closes on any mouse click; keep clicks on media and controls inside the lightbox.
        this.addEventListener(
          'pointerup',
          (event) => {
            if (
              event.target.closest(
                '.product-media-modal__content > img, .product-lightbox__thumbs, .product-lightbox__arrow'
              )
            ) {
              event.stopPropagation();
            }
          },
          true
        );

        this.addEventListener('keydown', (event) => {
          if (!this.hasAttribute('open')) return;
          if (event.key === 'ArrowLeft') this.step(-1);
          if (event.key === 'ArrowRight') this.step(1);
        });

        this.content?.addEventListener('click', this.onContentClick.bind(this));
        this.content?.addEventListener('mousemove', this.onMouseMove.bind(this));
        this.content?.addEventListener('touchstart', this.onTouchStart.bind(this), { passive: true });
        this.content?.addEventListener('touchmove', this.onTouchMove.bind(this), { passive: false });
        this.content?.addEventListener('touchend', this.onTouchEnd.bind(this));
      }

      hide() {
        this.resetZoom();
        super.hide();
      }

      show(opener) {
        super.show(opener);
        this.showActiveMedia();
      }

      getItems() {
        if (!this.content) return [];
        return Array.from(this.content.children).filter((element, index) => {
          if (!element.hasAttribute('data-media-id')) return false;
          if (index > 0 && element.classList.contains('product__media-item--variant')) return false;
          return true;
        });
      }

      showActiveMedia() {
        const items = this.getItems();
        const mediaId = this.openedBy?.getAttribute('data-media-id');
        const index = Math.max(
          0,
          items.findIndex((item) => item.getAttribute('data-media-id') === mediaId)
        );
        this.buildThumbnails(items);
        this.setActive(index);
      }

      buildThumbnails(items) {
        this.classList.toggle('product-lightbox--single', items.length < 2);
        if (!this.thumbsList) return;
        this.thumbsList.innerHTML = '';
        const labelTemplate = this.dataset.thumbLabel || '';

        items.forEach((item, index) => {
          const source = item.tagName === 'IMG' ? item : item.querySelector('img');
          const listItem = document.createElement('li');
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'product-lightbox__thumb';
          button.setAttribute('aria-label', labelTemplate.replace('__index__', index + 1));

          if (source) {
            const thumb = document.createElement('img');
            thumb.src = this.thumbnailUrl(source.getAttribute('src') || source.currentSrc);
            thumb.alt = '';
            thumb.width = 120;
            thumb.height = 120;
            thumb.loading = 'lazy';
            button.appendChild(thumb);
          }

          button.addEventListener('click', () => this.setActive(index));
          listItem.appendChild(button);
          this.thumbsList.appendChild(listItem);
        });
      }

      thumbnailUrl(src) {
        if (!src) return '';
        try {
          const url = new URL(src, window.location.origin);
          url.searchParams.set('width', '160');
          url.searchParams.delete('height');
          return url.toString();
        } catch (error) {
          return src;
        }
      }

      step(direction) {
        const items = this.getItems();
        if (items.length < 2) return;
        this.setActive((this.activeIndex + direction + items.length) % items.length);
      }

      setActive(index) {
        const items = this.getItems();
        if (!items.length) return;
        this.resetZoom();
        window.pauseAllMedia?.();
        this.activeIndex = Math.max(0, Math.min(index, items.length - 1));

        Array.from(this.content.children).forEach((element) => element.classList.remove('active'));
        const activeMedia = items[this.activeIndex];
        activeMedia.classList.add('active');

        this.thumbsList?.querySelectorAll('.product-lightbox__thumb').forEach((thumb, thumbIndex) => {
          const isCurrent = thumbIndex === this.activeIndex;
          thumb.setAttribute('aria-current', isCurrent ? 'true' : 'false');
          if (isCurrent) thumb.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        });

        const activeMediaTemplate = activeMedia.querySelector('template');
        const activeMediaContent = activeMediaTemplate ? activeMediaTemplate.content : null;
        if (
          activeMedia.nodeName == 'DEFERRED-MEDIA' &&
          activeMediaContent &&
          activeMediaContent.querySelector('.js-youtube')
        )
          activeMedia.loadContent();
      }

      activeImage() {
        const active = this.content?.querySelector(':scope > .active');
        return active && active.tagName === 'IMG' ? active : null;
      }

      resetZoom() {
        this.content?.querySelectorAll(':scope > img.is-zoomed').forEach((image) => {
          image.classList.remove('is-zoomed');
          image.style.transformOrigin = '';
        });
      }

      setOrigin(image, clientX, clientY) {
        const rect = image.getBoundingClientRect();
        const x = Math.min(Math.max(((clientX - rect.left) / rect.width) * 100, 0), 100);
        const y = Math.min(Math.max(((clientY - rect.top) / rect.height) * 100, 0), 100);
        image.style.transformOrigin = `${x}% ${y}%`;
      }

      onContentClick(event) {
        if (this.suppressClick) {
          this.suppressClick = false;
          return;
        }
        const image = this.activeImage();
        if (!image || event.target !== image) return;
        if (image.classList.contains('is-zoomed')) {
          this.resetZoom();
        } else {
          this.setOrigin(image, event.clientX, event.clientY);
          image.classList.add('is-zoomed');
        }
      }

      onMouseMove(event) {
        const image = this.activeImage();
        if (!image || !image.classList.contains('is-zoomed')) return;
        const rect = this.content.getBoundingClientRect();
        const x = Math.min(Math.max(((event.clientX - rect.left) / rect.width) * 100, 0), 100);
        const y = Math.min(Math.max(((event.clientY - rect.top) / rect.height) * 100, 0), 100);
        image.style.transformOrigin = `${x}% ${y}%`;
      }

      onTouchStart(event) {
        if (event.touches.length !== 1) return;
        this.touchStartX = event.touches[0].clientX;
        this.touchStartY = event.touches[0].clientY;
        this.touchMoved = false;
      }

      onTouchMove(event) {
        if (event.touches.length !== 1) return;
        const image = this.activeImage();
        const touch = event.touches[0];
        if (Math.abs(touch.clientX - this.touchStartX) > 10 || Math.abs(touch.clientY - this.touchStartY) > 10) {
          this.touchMoved = true;
        }
        if (image && image.classList.contains('is-zoomed')) {
          event.preventDefault();
          const rect = this.content.getBoundingClientRect();
          const x = Math.min(Math.max(((touch.clientX - rect.left) / rect.width) * 100, 0), 100);
          const y = Math.min(Math.max(((touch.clientY - rect.top) / rect.height) * 100, 0), 100);
          image.style.transformOrigin = `${100 - x}% ${100 - y}%`;
        }
      }

      onTouchEnd(event) {
        if (!this.touchMoved) return;
        this.suppressClick = true;
        window.setTimeout(() => {
          this.suppressClick = false;
        }, 400);
        const image = this.activeImage();
        if (image && image.classList.contains('is-zoomed')) return;
        const touch = event.changedTouches[0];
        const deltaX = touch.clientX - this.touchStartX;
        const deltaY = touch.clientY - this.touchStartY;
        if (Math.abs(deltaX) > 50 && Math.abs(deltaX) > Math.abs(deltaY)) {
          this.step(deltaX < 0 ? 1 : -1);
        }
      }
    }
  );
}
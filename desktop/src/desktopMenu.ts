export interface MenuActions {
  quit(): Promise<void>;
  isFullscreen(): Promise<boolean>;
  setFullscreen(on: boolean): Promise<boolean>;
  /** Text size, 1 being normal. With `next`, changes it to the next step first. */
  textSize(next: boolean): Promise<number>;
}

/**
 * A small window for what a full-screen game must always offer: a way out, a
 * way to a normal window, and larger text. F10 opens it, or the Menu and View
 * buttons on a controller.
 */
export function createDesktopMenu(game: MenuActions) {
  let dialog: HTMLDialogElement | null = null;

  const build = () => {
    const el = document.createElement('dialog');
    el.id = 'desktop-menu';
    el.setAttribute('aria-label', 'Game menu');
    const title = document.createElement('p');
    title.textContent = 'Your city is saved.';
    const button = (label: string, press: () => void) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.addEventListener('click', press);
      el.append(b);
      return b;
    };
    el.append(title);
    button('Keep playing', () => el.close());
    const size = button('', () => {
      void game.isFullscreen().then((full) => game.setFullscreen(!full));
      el.close();
    });
    const text = button('', () => void game.textSize(true).then(showTextSize));
    const showTextSize = (zoom: number) => {
      text.textContent = `Text size: ${Math.round(zoom * 100)}%`;
    };
    void game.textSize(false).then(showTextSize);
    button('Quit to desktop', () => void game.quit());
    document.body.append(el);
    return { el, size };
  };

  return {
    toggle() {
      if (dialog?.open) {
        dialog.close();
        return;
      }
      dialog?.remove();
      const { el, size } = build();
      dialog = el;
      void game.isFullscreen().then((full) => {
        size.textContent = full ? 'Play in a window' : 'Fill the screen';
        el.showModal();
      });
    },
  };
}

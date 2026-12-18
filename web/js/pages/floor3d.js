/* 3D 户型页：模板切换、内嵌主题统一、户型图仅对照 */
(function () {
  let _compareURL = null;
  let _frameLoadHandler = null;

  function injectTheme(frame) {
    try {
      const doc = frame.contentDocument;
      if (!doc || !doc.head) return;
      let style = doc.getElementById('project-embed-theme');
      if (!style) {
        style = doc.createElement('style');
        style.id = 'project-embed-theme';
        doc.head.appendChild(style);
      }
      style.textContent = [
        ':root{--accent:#1F5E4D;--accent-soft:#E7F0EC;--bg:#F4F2EC;--paper:#F7F5F0;--panel:#FFFFFF;--line:#DAD6CB;--ink:#17313A;--muted:#5C6B66;}',
        'html,body{font-family:"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif;}',
        'button,select,input{font-family:inherit;}'
      ].join('\n');
    } catch (err) {
      // 同源失败时保持原页面样式，不影响功能
    }
  }

  window.mount_3d = function () {
    const frame = document.getElementById('floorplan-frame');
    const btns = $$('.template-btn');
    const uploadInput = document.getElementById('fp-upload');
    const clearBtn = document.getElementById('fp-clear');
    const sideClear = document.getElementById('fp-side-clear');
    const side = document.getElementById('fp-compare');
    const shell = document.getElementById('floor3d-shell');
    const compareImg = document.getElementById('fp-compare-img');
    const compareName = document.getElementById('fp-compare-name');

    let currentPreset = 'san2';
    let objectURL = null;

    const loadPreset = (preset) => {
      currentPreset = preset;
      btns.forEach((b) => {
        const active = b.dataset.preset === preset;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      frame.src = '3d-app/index.html?view=3d&embed=project&preset=' + encodeURIComponent(preset);
    };

    btns.forEach((b) => b.addEventListener('click', () => loadPreset(b.dataset.preset)));

    _frameLoadHandler = () => injectTheme(frame);
    frame.addEventListener('load', _frameLoadHandler);
    injectTheme(frame);

    const showCompare = (src, name) => {
      compareImg.src = src;
      compareName.textContent = name || '';
      side.hidden = false;
      shell.classList.remove('no-compare');
      clearBtn.hidden = false;
    };
    const hideCompare = () => {
      side.hidden = true;
      shell.classList.add('no-compare');
      compareImg.removeAttribute('src');
      compareName.textContent = '';
      clearBtn.hidden = true;
      uploadInput.value = '';
      if (objectURL) {
        URL.revokeObjectURL(objectURL);
        objectURL = null;
      }
      _compareURL = null;
    };

    uploadInput.addEventListener('change', () => {
      const file = uploadInput.files && uploadInput.files[0];
      if (!file) return;
      if (!file.type || !file.type.startsWith('image/')) {
        showToast('请选择图片文件');
        uploadInput.value = '';
        return;
      }
      if (file.size > 15 * 1024 * 1024) {
        showToast('图片过大，请选择 15MB 以内的图片');
        uploadInput.value = '';
        return;
      }
      if (objectURL) URL.revokeObjectURL(objectURL);
      objectURL = URL.createObjectURL(file);
      _compareURL = objectURL;
      showCompare(objectURL, file.name);
      showToast('已载入户型图对照，不会改变三维模型');
    });

    clearBtn.addEventListener('click', hideCompare);
    sideClear.addEventListener('click', hideCompare);

    window._floor3dCleanup = () => {
      frame.removeEventListener('load', _frameLoadHandler);
      if (objectURL) URL.revokeObjectURL(objectURL);
      objectURL = null;
      _compareURL = null;
    };
  };

  window.unmount_3d = function () {
    if (typeof window._floor3dCleanup === 'function') {
      window._floor3dCleanup();
      window._floor3dCleanup = null;
    }
  };
})();

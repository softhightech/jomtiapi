(function () {
    if (
        !window.wc ||
        !window.wc.wcBlocksRegistry ||
        !window.wc.wcSettings ||
        !window.wp ||
        !window.wp.element ||
        !window.wp.htmlEntities
    ) {
        return;
    }

    var settings = window.wc.wcSettings.getSetting('jomti_zazu_data', {});
    var decode = window.wp.htmlEntities.decodeEntities;
    var el = window.wp.element.createElement;

    var title = decode(settings.title || 'Pay with Zazu');
    var description = decode(settings.description || 'Secure payment powered by Jomti.');

    var Label = function () {
        return el('span', { className: 'jomti-blocks-label' }, title);
    };

    var Content = function () {
        return el(
            'div',
            { className: 'jomti-checkout-card jomti-checkout-card--blocks' },
            el('p', { className: 'jomti-checkout-card__title' }, 'Secure Redirect Checkout'),
            el('p', { className: 'jomti-checkout-card__text' }, description)
        );
    };

    window.wc.wcBlocksRegistry.registerPaymentMethod({
        name: 'jomti_zazu',
        label: el(Label, null),
        ariaLabel: title,
        content: el(Content, null),
        edit: el(Content, null),
        canMakePayment: function () {
            return true;
        },
        supports: {
            features: settings.supports || ['products']
        }
    });
})();

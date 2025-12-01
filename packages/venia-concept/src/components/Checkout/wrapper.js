import React, { Component } from 'react';
import { connect } from 'react-redux';
import { array, bool, func, object, oneOf, shape, string } from 'prop-types';

import { Util } from '@magento/peregrine';
import { getShippingMethods } from 'src/actions/cart';
import {
    beginCheckout,
    editOrder,
    resetCheckout,
    submitAddress,
    submitOrder,
    submitPaymentMethod,
    submitShippingMethod
} from 'src/actions/checkout';

import Flow from './flow';

const { BrowserPersistence } = Util;
const storage = new BrowserPersistence();

const isAddressValid = address => !!(address && address.email);
const isCartReady = cart => {
    // Check if cart has items
    if (!cart.details || cart.details.items_count <= 0) {
        return false;
    }

    // Check if subtotal meets minimum order amount
    const subtotal = cart.totals && cart.totals.subtotal ? cart.totals.subtotal : 0;
    const minimumOrderAmount = cart.totals && cart.totals.minimum_order_amount 
        ? cart.totals.minimum_order_amount 
        : 0;

    // If minimum order amount is not set (0), allow checkout (backend will validate)
    // Otherwise, check if subtotal meets the minimum
    return minimumOrderAmount === 0 || subtotal >= minimumOrderAmount;
};
const isCheckoutReady = (checkout, cart) => {
    // Check if checkout form is complete
    const isFormComplete = (
        isPaymentMethodReady() &&
        isShippingInfoReady() &&
        isShippingMethodReady(checkout)
    );

    if (!isFormComplete) {
        return false;
    }

    // Also check if subtotal meets minimum order amount
    if (!cart || !cart.totals) {
        return false;
    }

    const subtotal = cart.totals.subtotal ? cart.totals.subtotal : 0;
    const minimumOrderAmount = cart.totals.minimum_order_amount 
        ? cart.totals.minimum_order_amount 
        : 0;

    // If minimum order amount is not set (0), allow checkout (backend will validate)
    // Otherwise, check if subtotal meets the minimum
    return minimumOrderAmount === 0 || subtotal >= minimumOrderAmount;
};
const isPaymentMethodReady = () => {
    const paymentMethod = storage.getItem('paymentMethod');
    return !!paymentMethod;
};
const isShippingInfoReady = () => {
    const address = storage.getItem('address');
    return isAddressValid(address);
};
const isShippingMethodReady = checkout => !!checkout.shippingMethod;

class CheckoutWrapper extends Component {
    static propTypes = {
        beginCheckout: func.isRequired,
        cart: shape({
            details: object,
            guestCartId: string,
            paymentMethods: array,
            shippingMethods: array,
            totals: object
        }),
        checkout: shape({
            editing: oneOf(['address', 'paymentMethod', 'shippingMethod']),
            paymentMethod: string,
            paymentTitle: string,
            shippingMethod: string,
            shippingTitle: string,
            step: oneOf(['cart', 'form', 'receipt']).isRequired,
            submitting: bool.isRequired
        }),
        editOrder: func.isRequired,
        resetCheckout: func.isRequired,
        submitAddress: func.isRequired,
        submitOrder: func.isRequired,
        submitPaymentMethod: func.isRequired,
        submitShippingMethod: func.isRequired
    };

    render() {
        const {
            cart,
            checkout,

            beginCheckout,
            editOrder,
            getShippingMethods,
            requestOrder,
            resetCheckout,
            submitAddress,
            submitOrder,
            submitPaymentMethod,
            submitShippingMethod
        } = this.props;

        // ensure state slices are present
        if (!(cart && checkout)) {
            return null;
        }

        const actions = {
            beginCheckout,
            editOrder,
            getShippingMethods,
            requestOrder,
            resetCheckout,
            submitAddress,
            submitOrder,
            submitPaymentMethod,
            submitShippingMethod
        };

        const {
            paymentMethods: availablePaymentMethods,
            shippingMethods: availableShippingMethods
        } = cart;
        const {
            paymentMethod,
            paymentTitle,
            shippingMethod,
            shippingTitle
        } = checkout;

        const miscProps = {
            availablePaymentMethods,
            availableShippingMethods,
            isCartReady: isCartReady(cart),
            isCheckoutReady: isCheckoutReady(checkout, cart),
            isPaymentMethodReady: isPaymentMethodReady(),
            isShippingInformationReady: isShippingInfoReady(),
            isShippingMethodReady: isShippingMethodReady(checkout),
            paymentMethod,
            paymentTitle,
            shippingMethod,
            shippingTitle
        };

        const flowProps = { actions, cart, checkout, ...miscProps };

        return <Flow {...flowProps} />;
    }
}

const mapStateToProps = ({ cart, checkout }) => ({ cart, checkout });

const mapDispatchToProps = {
    beginCheckout,
    editOrder,
    getShippingMethods,
    resetCheckout,
    submitAddress,
    submitOrder,
    submitPaymentMethod,
    submitShippingMethod
};

export default connect(
    mapStateToProps,
    mapDispatchToProps
)(CheckoutWrapper);

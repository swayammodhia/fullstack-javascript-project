import { Stack, TextField, Typography, Button, Menu, MenuItem, Select, Grid, FormControl, Radio, Paper, IconButton, Box, useTheme, useMediaQuery} from '@mui/material'
import { LoadingButton } from '@mui/lab'
import React, { useEffect, useState } from 'react'
import { Cart } from '../../cart/components/Cart'
import { useForm } from 'react-hook-form'
import { useDispatch, useSelector } from 'react-redux'
import { addAddressAsync, selectAddressStatus, selectAddresses } from '../../address/AddressSlice'
import { selectLoggedInUser } from '../../auth/AuthSlice'
import { Link, useNavigate } from 'react-router-dom'
import { createOrderAsync, selectCurrentOrder, selectOrderStatus } from '../../order/OrderSlice'
import { resetCartByUserIdAsync, selectCartItems } from '../../cart/CartSlice'
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { SHIPPING, TAXES } from '../../../constants'
import {motion} from 'framer-motion'

export const Checkout = () => {
    const status=''
    const addresses=useSelector(selectAddresses)
    const [selectedAddress,setSelectedAddress]=useState(addresses[0])
    const [selectedPaymentMethod,setSelectedPaymentMethod]=useState('COD')
    const [isProcessingPayment, setIsProcessingPayment] = useState(false)
    const { register, handleSubmit, watch, reset,formState: { errors }} = useForm()
    const dispatch=useDispatch()
    const loggedInUser=useSelector(selectLoggedInUser)
    const addressStatus=useSelector(selectAddressStatus)
    const navigate=useNavigate()
    const cartItems=useSelector(selectCartItems)
    const orderStatus=useSelector(selectOrderStatus)
    const currentOrder=useSelector(selectCurrentOrder)
    const orderTotal=cartItems.reduce((acc,item)=>(item.product.price*item.quantity)+acc,0)
    const theme=useTheme()
    const is900=useMediaQuery(theme.breakpoints.down(900))
    const is480=useMediaQuery(theme.breakpoints.down(480))
    
    useEffect(()=>{
        if(addressStatus==='fulfilled'){
            reset()
        }
        else if(addressStatus==='rejected'){
            alert('Error adding your address')
        }
    },[addressStatus])

    // For COD orders - keep existing Redux flow
    useEffect(()=>{
        if(currentOrder && currentOrder?._id && selectedPaymentMethod === 'COD'){
            dispatch(resetCartByUserIdAsync(loggedInUser?._id))
            navigate(`/order-success/${currentOrder?._id}`)
        }
    },[currentOrder, selectedPaymentMethod])
    
    const handleAddAddress=(data)=>{
        const address={...data,user:loggedInUser._id}
        dispatch(addAddressAsync(address))
    }

    // Handle Stripe payment
    const handleStripePayment = async () => {
        setIsProcessingPayment(true)
        try {
            const orderData = {
                user: loggedInUser._id,
                cartItems: cartItems,
                address: selectedAddress,
                paymentMode: 'CARD',
                total: orderTotal + SHIPPING + TAXES
            }

            const response = await fetch(`${process.env.REACT_APP_BASE_URL}/stripe/create-checkout-session`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(orderData)
            })

            const data = await response.json()
            
            if (data.url) {
                // Redirect to Stripe checkout
                window.location.href = data.url
            } else {
                throw new Error('Failed to create checkout session')
            }
        } catch (error) {
            console.error('Stripe payment error:', error)
            alert('Failed to process payment. Please try again.')
        } finally {
            setIsProcessingPayment(false)
        }
    }

    // Handle COD payment
    const handleCODPayment = () => {
        const order = {
            user: loggedInUser._id,
            item: cartItems,
            address: selectedAddress,
            paymentMode: 'COD',
            total: orderTotal + SHIPPING + TAXES
        }
        dispatch(createOrderAsync(order))
    }

    const handleCreateOrder = () => {
        if (!selectedAddress) {
            alert('Please select an address')
            return
        }
        
        if (cartItems.length === 0) {
            alert('Your cart is empty')
            return
        }

        if (selectedPaymentMethod === 'CARD') {
            handleStripePayment()
        } else {
            handleCODPayment()
        }
    }

    return (
        <Stack flexDirection={'row'} p={2} rowGap={10} justifyContent={'center'} flexWrap={'wrap'} mb={'5rem'} mt={2} columnGap={4} alignItems={'flex-start'}>

            {/* left box */}
            <Stack rowGap={4}>

                {/* heading */}
                <Stack flexDirection={'row'} columnGap={is480?0.3:1} alignItems={'center'}>
                    <motion.div whileHover={{x:-5}}>
                        <IconButton component={Link} to={"/cart"}><ArrowBackIcon fontSize={is480?"medium":'large'}/></IconButton>
                    </motion.div>
                    <Typography variant='h4'>Shipping Information</Typography>
                </Stack>

                {/* address form */}
                <Stack component={'form'} noValidate rowGap={2} onSubmit={handleSubmit(handleAddAddress)}>
                        <Stack>
                            <Typography gutterBottom>Type</Typography>
                            <TextField placeholder='Eg. Home, Business' {...register("type",{required:true})}/>
                        </Stack>

                        <Stack>
                            <Typography gutterBottom>Street</Typography>
                            <TextField {...register("street",{required:true})}/>
                        </Stack>

                        <Stack>
                            <Typography gutterBottom>Country</Typography>
                            <TextField {...register("country",{required:true})}/>
                        </Stack>

                        <Stack>
                            <Typography gutterBottom>Phone Number</Typography>
                            <TextField type='number' {...register("phoneNumber",{required:true})}/>
                        </Stack>

                        <Stack flexDirection={'row'}>
                            <Stack width={'100%'}>
                                <Typography gutterBottom>City</Typography>
                                <TextField {...register("city",{required:true})}/>
                            </Stack>
                            <Stack width={'100%'}>
                                <Typography gutterBottom>State</Typography>
                                <TextField {...register("state",{required:true})}/>
                            </Stack>
                            <Stack width={'100%'}>
                                <Typography gutterBottom>Postal Code</Typography>
                                <TextField type='number' {...register("postalCode",{required:true})}/>
                            </Stack>
                        </Stack>

                        <Stack flexDirection={'row'} alignSelf={'flex-end'} columnGap={1}>
                            <LoadingButton loading={status==='pending'} type='submit' variant='contained'>add</LoadingButton>
                            <Button color='error' variant='outlined' onClick={()=>reset()}>Reset</Button>
                        </Stack>
                </Stack>

                {/* existing address */}
                <Stack rowGap={3}>
                    <Stack>
                        <Typography variant='h6'>Address</Typography>
                        <Typography variant='body2' color={'text.secondary'}>Choose from existing Addresses</Typography>
                    </Stack>

                    <Grid container gap={2} width={is900?"auto":'50rem'} justifyContent={'flex-start'} alignContent={'flex-start'}>
                            {
                                addresses.map((address,index)=>(
                                    <FormControl item key={address._id}>
                                        <Stack p={is480?2:2} width={is480?'100%':'20rem'} height={is480?'auto':'15rem'} rowGap={2} component={Paper} elevation={1}>

                                            <Stack flexDirection={'row'} alignItems={'center'}>
                                                <Radio checked={selectedAddress===address} name='addressRadioGroup' value={selectedAddress} onChange={(e)=>setSelectedAddress(addresses[index])}/>
                                                <Typography>{address.type}</Typography>
                                            </Stack>

                                            {/* details */}
                                            <Stack>
                                                <Typography>{address.street}</Typography>
                                                <Typography>{address.state}, {address.city}, {address.country}, {address.postalCode}</Typography>
                                                <Typography>{address.phoneNumber}</Typography>
                                            </Stack>
                                        </Stack>
                                    </FormControl>
                                ))
                            }
                    </Grid>
                </Stack>
                
                {/* payment methods */}
                <Stack rowGap={3}>
                        <Stack>
                            <Typography variant='h6'>Payment Methods</Typography>
                            <Typography variant='body2' color={'text.secondary'}>Please select a payment method</Typography>
                        </Stack>
                        
                        <Stack rowGap={2}>
                            <Stack flexDirection={'row'} justifyContent={'flex-start'} alignItems={'center'}>
                                <Radio value={selectedPaymentMethod} name='paymentMethod' checked={selectedPaymentMethod==='COD'} onChange={()=>setSelectedPaymentMethod('COD')}/>
                                <Typography>Cash on Delivery</Typography>
                            </Stack>

                            <Stack flexDirection={'row'} justifyContent={'flex-start'} alignItems={'center'}>
                                <Radio value={selectedPaymentMethod} name='paymentMethod' checked={selectedPaymentMethod==='CARD'} onChange={()=>setSelectedPaymentMethod('CARD')}/>
                                <Typography>Credit/Debit Card (Stripe)</Typography>
                            </Stack>
                        </Stack>
                </Stack>
            </Stack>

            {/* right box */}
            <Stack width={is900?'100%':'auto'} alignItems={is900?'flex-start':''}>
                <Typography variant='h4'>Order summary</Typography>
                <Cart checkout={true}/>
                <LoadingButton 
                    fullWidth 
                    loading={orderStatus==='pending' || isProcessingPayment} 
                    variant='contained' 
                    onClick={handleCreateOrder} 
                    size='large'
                    disabled={!selectedAddress}
                >
                    {selectedPaymentMethod === 'CARD' ? 'Pay with Stripe' : 'Place Order (COD)'}
                </LoadingButton>
            </Stack>

        </Stack>
    )
}
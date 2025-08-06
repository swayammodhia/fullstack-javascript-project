import { Box, Button, Paper, Stack, Typography, useMediaQuery, useTheme } from '@mui/material'
import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { resetCurrentOrder, selectCurrentOrder } from '../features/order/OrderSlice'
import { selectUserInfo } from '../features/user/UserSlice'
import { selectLoggedInUser } from '../features/auth/AuthSlice'
import { resetCartByUserIdAsync } from '../features/cart/CartSlice'
import { orderSuccessAnimation } from '../assets'
import Lottie from 'lottie-react'

export const OrderSuccessPage = () => {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { id: orderId } = useParams() // Get order ID from URL
  const currentOrder = useSelector(selectCurrentOrder)
  const userDetails = useSelector(selectUserInfo)
  const loggedInUser = useSelector(selectLoggedInUser)
  const [orderDetails, setOrderDetails] = useState(null)
  const [loading, setLoading] = useState(true)

  const theme = useTheme()
  const is480 = useMediaQuery(theme.breakpoints.down(480))

  useEffect(() => {
    const handleOrderSuccess = async () => {
      try {
        // If we have currentOrder from Redux (COD payment), use it
        if (currentOrder && currentOrder._id) {
          setOrderDetails(currentOrder)
          setLoading(false)
          return
        }

        // If we have orderId from URL params (Stripe payment), fetch order details
        if (orderId) {
          // Clear the cart since payment was successful
          if (loggedInUser?._id) {
            dispatch(resetCartByUserIdAsync(loggedInUser._id))
          }

          // Fetch order details from backend
          const response = await fetch(`${process.env.REACT_APP_BASE_URL}/orders/${orderId}`, {
            method: 'GET',
            credentials: 'include', // Include cookies for authentication
            headers: {
              'Content-Type': 'application/json',
            }
          })

          if (response.ok) {
            const order = await response.json()
            setOrderDetails(order)
          } else {
            console.error('Failed to fetch order details')
            // Fallback: create a basic order object
            setOrderDetails({ _id: orderId })
          }
        } else {
          // No order information available, redirect to home
          navigate('/')
          return
        }
      } catch (error) {
        console.error('Error handling order success:', error)
        // Create minimal order object to prevent crashes
        setOrderDetails({ _id: orderId || 'unknown' })
      } finally {
        setLoading(false)
      }
    }

    handleOrderSuccess()
  }, [orderId, currentOrder, navigate, dispatch, loggedInUser])

  const handleGoToOrders = () => {
    // Clear current order from Redux
    dispatch(resetCurrentOrder())
    navigate('/orders')
  }

  if (loading) {
    return (
      <Stack
        width={'100vw'}
        height={'100vh'}
        justifyContent={'center'}
        alignItems={'center'}
      >
        <Typography>Loading order details...</Typography>
      </Stack>
    )
  }

  if (!orderDetails) {
    return (
      <Stack
        width={'100vw'}
        height={'100vh'}
        justifyContent={'center'}
        alignItems={'center'}
      >
        <Typography>Order not found</Typography>
        <Button component={Link} to="/" variant="contained" sx={{ mt: 2 }}>
          Go Home
        </Button>
      </Stack>
    )
  }

  return (
    <Stack
      width={'100vw'}
      height={'100vh'}
      justifyContent={'center'}
      alignItems={'center'}
    >
      <Stack
        component={Paper}
        boxShadow={is480 ? 'none' : ''}
        rowGap={3}
        elevation={1}
        p={is480 ? 1 : 4}
        justifyContent={'center'}
        alignItems={'center'}
      >
        <Box width={'10rem'} height={'7rem'}>
          <Lottie animationData={orderSuccessAnimation} />
        </Box>

        <Stack
          mt={2}
          textAlign={'center'}
          justifyContent={'center'}
          alignItems={'center'}
          rowGap={1}
        >
          <Typography variant='h6' fontWeight={400}>
            Hey {userDetails?.name || 'there'}
          </Typography>
          <Typography variant='h5'>
            Your Order #{orderDetails._id} is confirmed
          </Typography>
          <Typography variant='body2' color='text.secondary'>
            Thank you for shopping with us ❤️
          </Typography>
          {orderDetails.paymentMode === 'CARD' && (
            <Typography variant='body2' color='success.main' sx={{ mt: 1 }}>
              Payment successful via Stripe
            </Typography>
          )}
        </Stack>

        <Button
          onClick={handleGoToOrders}
          size={is480 ? 'small' : ''}
          variant='contained'
        >
          Check order status in my orders
        </Button>
      </Stack>
    </Stack>
  )
}
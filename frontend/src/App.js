import { BrowserRouter, BrowserRouter as Router } from 'react-router-dom';
import { Routes, Route } from 'react-router-dom';
import './App.css';
import Navbar from './Components/Navbar/Navbar';
import Footer from './Components/Footer/Footer';
import Carousel from './Components/Carousel/HomeCarousel';
import ProtectedRoute from './Components/ProtectedRoute/ProtectedRoute';
import Home from './Pages/Home';
import Cart from './Pages/Cart';
import Shop from './Pages/Shop';
import Offers from './Components/Offers/Offers';
import About from './Pages/About';
import TrackOrder from './Pages/TrackOrder';
import SignInSignUp from './Pages/SignInSignUp';
import Profile from './Pages/Profile';
import EditProfile from './Pages/EditProfile';
import MyOrders from './Pages/MyOrders';
import NewArrivals from './Components/NewArrivals/NewArrivals';
import CheckoutForm from './Components/CheckoutForm/CheckoutForm';
import Product from './Pages/Product';
import { ShopProvider } from './Context/ShopContext';
import PaymentSuccess from './Pages/PaymentSuccess';
import OrderDetails from './Components/OrderDetails/OrderDetails';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Company from './Components/Company/Company';
import GetHelp from './Components/GetHelp/GetHelp';

function App() {
  return (
    <div>
      <ShopProvider>
        <ToastContainer position="top-right" autoClose={3000} hideProgressBar={false} newestOnTop closeOnClick pauseOnFocusLoss draggable pauseOnHover />
        <BrowserRouter>
          <Navbar />
          <Routes>
            <Route path="/" element={<Home/>} />
            <Route path="/products" element={<Shop/>} />
            <Route path="/product/:id" element={<Product/>} />
            <Route path="/promotions" element={<Offers/>} />
            <Route path="/new-arrivals" element={<NewArrivals/>} />
            <Route path="/about" element={<About/>} />
            <Route path="/track-order" element={<TrackOrder/>} />
            <Route path="/cart" element={<Cart/>} />
            <Route path="/sign-up" element={<SignInSignUp/>} />
            <Route path="/user-profile" element={<ProtectedRoute component={Profile}/>} />
            <Route path="/edit-profile" element={<ProtectedRoute component={EditProfile}/>} />
            <Route path="/checkout" element={<ProtectedRoute component={CheckoutForm}/>} />
            <Route path="/my-orders" element={<ProtectedRoute component={MyOrders}/>} />
            <Route path="/order-details/:orderId" element={<ProtectedRoute component={OrderDetails}/>} />
            <Route path="/payment-success" element={<PaymentSuccess />} />
            <Route path="/about-us" element={<Company />} />
            <Route path="/get-help" element={<GetHelp />} />
          </Routes>
          <Footer />
        </BrowserRouter>
      </ShopProvider>
    </div>
  );
}

export default App;

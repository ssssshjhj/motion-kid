import { createRouter, createWebHashHistory } from 'vue-router';
import Home from '../views/Home.vue';
import Admin from '../views/Admin.vue';
import Records from '../views/Records.vue';  

const routes = [
  { path: '/', component: Home },
  { path: '/admin', component: Admin },
  { path: '/records', component: Records },  
];


const router = createRouter({
  history: createWebHashHistory(),
  routes,
});

export default router;
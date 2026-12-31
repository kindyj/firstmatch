// The router puts every file of this folder in the iPhone app, `.web.tsx` ones too. The choice
// between the website and the iPhone is made in first-screen, where the bundler leaves one out.
export { FirstScreen as default, firstMetadata as generateMetadata } from '@/first-screen';

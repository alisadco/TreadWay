import { fn } from 'storybook/test'
import ShopSetup from './ShopSetup'

export default {
  title: 'Shops/ShopSetup',
  component: ShopSetup,
  args: { onCreate: fn(), onJoin: fn() },
}

export const Default = {}
export const BadCode = { args: { error: 'No shop has that code. Check it and try again.' } }

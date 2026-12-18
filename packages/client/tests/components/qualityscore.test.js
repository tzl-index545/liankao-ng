import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import QualityScore from '../../src/components/QualityScore.vue'

describe('QualityScore Component', () => {
  it('shows the weighted score together with the number of raters', () => {
    const wrapper = mount(QualityScore, {
      props: { value: 4.5, count: 18 }
    })

    expect(wrapper.text()).toContain('👑4.50')
    expect(wrapper.find('.quality-count').text()).toContain('18 人评分')
    expect(wrapper.find('.quality-count').attributes('aria-label')).toBe('18 人评分')
  })

  it('shows a zero count for a rating target that has not been rated yet', () => {
    const wrapper = mount(QualityScore, {
      props: { value: null, count: 0 }
    })

    expect(wrapper.text()).toContain('-')
    expect(wrapper.find('.quality-count').text()).toContain('0 人评分')
  })

  it('omits the count when the API does not provide it', () => {
    const wrapper = mount(QualityScore, {
      props: { value: 4.5 }
    })

    expect(wrapper.text()).toContain('👑4.50')
    expect(wrapper.find('.quality-count').exists()).toBe(false)
  })

  it('uses the large presentation intended for detail headers', () => {
    const wrapper = mount(QualityScore, {
      props: { value: 3.75, count: 6, large: true }
    })

    expect(wrapper.classes()).toContain('quality-summary--large')
  })
})

export const HIMU_NAME = 'হিমু';

export const HIMU_AVATARS = [
  {
    id: 'himu-1',
    label: 'ক্লাসিক (আইভরি শার্ট)',
    url: '/himu-avatars/himu-1.svg',
  },
  {
    id: 'himu-2',
    label: 'স্মার্ট (নেভি ব্লেজার)',
    url: '/himu-avatars/himu-2.svg',
  },
  {
    id: 'himu-3',
    label: 'ফ্রেন্ডলি (চশমা ও পোলো)',
    url: '/himu-avatars/himu-3.svg',
  },
  {
    id: 'himu-4',
    label: 'ক্যাজুয়াল (অলিভ শার্ট)',
    url: '/himu-avatars/himu-4.svg',
  },
];

export function getHimuAvatarUrl(id) {
  const match = HIMU_AVATARS.find((item) => item.id === id);
  return match ? match.url : HIMU_AVATARS[0].url;
}

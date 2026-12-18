import HomeMasthead from "@/components/home/HomeMasthead";
import HomeSearchBar from "@/components/home/HomeSearchBar";
import HomeCategoryChips from "@/components/home/HomeCategoryChips";
import HomeSpecials from "@/components/home/HomeSpecials";
import HomeWhatsOn from "@/components/home/HomeWhatsOn";
import HomeListings from "@/components/home/HomeListings";
import HomeLocalChannels from "@/components/home/HomeLocalChannels";
import Seo from "@/components/Seo";
import { HN } from "@/lib/type";

const SECTION_GAP = 44;

const Index = () => {
  return (
    <>
    <Seo
      title="Hello Hoedspruit – Your Guide to the Lowveld"
      description="Discover the best restaurants, lodges, safari activities, events and specials in Hoedspruit, South Africa's Lowveld."
      path="/"
      jsonLd={[
        {
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Hello Hoedspruit",
          url: "https://hello-hoedspruit-hub.lovable.app",
          potentialAction: {
            "@type": "SearchAction",
            target: "https://hello-hoedspruit-hub.lovable.app/search?q={search_term_string}",
            "query-input": "required name=search_term_string",
          },
        },
        {
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Hello Hoedspruit",
          url: "https://hello-hoedspruit-hub.lovable.app",
          description: "Your Lowveld local guide to Hoedspruit's restaurants, lodges, activities, events and specials.",
        },
      ]}
    />

    <div
      className="home-page"
      style={{
        minHeight: "100vh",
        background: "#E6E0CC",
        paddingBottom: "var(--nav-clearance)",
        fontFamily: HN,
      }}
    >
      <HomeMasthead />
      <HomeSearchBar />
      <HomeCategoryChips />


      <div style={{ marginTop: SECTION_GAP }}>
        <HomeSpecials />
      </div>

      <div style={{ marginTop: SECTION_GAP }}>
        <HomeWhatsOn />
      </div>

      <div style={{ marginTop: SECTION_GAP }}>
        <HomeListings
          sectionKey="eat"
          categorySearch="%restaurant%"
          defaultTitle="Where to Eat"
          seeAllHref="/category/c867119f-8ca9-45a7-870e-6671f028748c"
        />
      </div>

      <div style={{ marginTop: SECTION_GAP }}>
        <HomeListings
          sectionKey="do"
          categorySearch={["%activit%", "%things to do%", "%adventure%"]}
          defaultTitle="What to Do"
          seeAllHref="/category/4dc26115-569e-4af7-868a-9f783f8a38eb"
        />
      </div>

      <div style={{ marginTop: SECTION_GAP }}>
        <HomeListings
          sectionKey="shop"
          categorySearch="%shop%"
          defaultTitle="Where to Shop"
          seeAllHref="/category/7b335bd5-3ce9-4ecd-92bd-3735804402b8"
        />
      </div>

      <div style={{ marginTop: SECTION_GAP }}>
        <HomeListings
          sectionKey="stay"
          categorySearch="%accommodation%"
          defaultTitle="Where to Stay"
          seeAllHref="/category/cef1c5ad-b199-41c9-bc8a-5834703a953a"
        />
      </div>

      <div style={{ marginTop: SECTION_GAP }}>
        <HomeLocalChannels />
      </div>
    </div>
    </>
  );

};

export default Index;
